(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.kb;
  const ui = HK.data.comfort;
  const { element } = HK;
  const byId = id => document.getElementById(id);
  const stop = new Set("а бы в во для до за из и или к как какой какая какие когда ли мне мой моему на надо нужно о об от по про с со у что это где".split(" "));
  const endings = /(?:иями|ами|ями|ыми|ими|ого|его|ому|ему|иях|ах|ях|ов|ев|ей|ом|ем|ой|ая|яя|ое|ее|ые|ие|ую|юю|ть|а|я|ы|и|у|ю|е|о)$/;
  const medical = /\b(?:medication|concussion)\b|(?:^| )(?:травм\S*|ушиб\S*|перелом\S*|сотряс\S*|вывих\S*|диагноз\S*|лекарств\S*|таблет\S*|лечить|лечение|болит|болят|боль|кровь|тошнит|ибупрофен\S*|парацетамол\S*|нурофен\S*|анальгин\S*|аспирин\S*|обезбол\S*|опух\S*|отек\S*|синяк\S*|рвота|головокруж\S*)(?: |$)/;

  function normalize(value) {
    return value.toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9]+/g, " ").trim();
  }

  function tokens(value) {
    return value.split(" ").filter(word => word && !stop.has(word)).map(word => {
      const stem = word.replace(endings, "");
      return stem.length >= 3 ? stem : word;
    });
  }

  const catalog = data.records.map(record => {
    const phrases = [...record.questions, ...record.synonyms].map(normalize);
    const aliases = [...new Set([...phrases, ...record.keywords.map(normalize)].flatMap(tokens))];
    return { record, phrases, aliases };
  });
  const catalogById = new Map(data.records.map(record => [record.id, record]));
  const questionFor = id => catalogById.get(id)?.questions[0];
  function quickQuestions(profile) {
    return [profileAnswer(profile) ? ui.personalized : ui.first, ...data.quick.slice(1).map(questionFor)];
  }

  // Расстояние Левенштейна не больше единицы: вставка, удаление или замена.
  function oneEdit(a, b) {
    if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    if (a.length > b.length) [a, b] = [b, a];
    let i = 0, j = 0, errors = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i += 1; j += 1; continue; }
      if (++errors > 1) return false;
      if (a.length === b.length) i += 1;
      j += 1;
    }
    return errors + (b.length - j) === 1;
  }
  const weights = new Map();
  catalog.forEach(entry => {
    entry.aliases.forEach(word => { weights.set(word, (weights.get(word) || 0) + 1); });
  });

  function rank(query) {
    const words = [...new Set(tokens(query))];
    return catalog.map(({ record, phrases, aliases }) => {
      const queryParts = query.split(" ");
      const phraseScore = phrases.reduce((best, phrase) => {
        if (phrase === query) return Math.max(best, 1000);
        if (!(" " + query + " ").includes(" " + phrase + " ")) {
          const parts = phrase.split(" ");
          if (parts.length !== queryParts.length) return best;
          const changed = parts.map((word, i) => [word, queryParts[i]]).filter(([a, b]) => a !== b);
          return changed.length === 1 && oneEdit(...changed[0]) ? Math.max(best, 20 + parts.length) : best;
        }
        return Math.max(best, phrase.includes(" ") ? 50 + tokens(phrase).length : 4);
      }, 0);
      const matched = words.filter(word => aliases.includes(word));
      const fuzzy = words.filter(word => !aliases.includes(word) && aliases.some(alias => oneEdit(word, alias)));
      const coverage = matched.length / Math.max(1, words.length);
      const tokenScore = matched.reduce((sum, word) => sum + (weights.get(word) <= 3 ? 3 : 1.4), 0);
      return { record, score: phraseScore + tokenScore + coverage * matched.length + fuzzy.length * (matched.length ? 2.4 : 1.5) };
    }).sort((a, b) => b.score - a.score);
  }

  function profileAnswer(profile) {
    const benchmark = profile && Object.prototype.hasOwnProperty.call(HK.data.profile.benchmarks, profile.position);
    if (!benchmark || !Array.isArray(profile.values) || profile.values.length !== HK.data.profile.skills.length ||
      !profile.values.every(value => Number.isInteger(value) && value >= 1 && value <= 10)) return "";
    const gaps = HK.profile.getGaps(profile.values, HK.data.profile.benchmarks[profile.position]);
    if (!gaps.length) return HK.data.profile.balanced;
    const exercises = gaps.map(({ index }) => {
      const [skill, , tasks] = HK.data.profile.skills[index];
      return skill + " — " + tasks[0];
    });
    return ["По сохранённому профилю можно начать с этих навыков:", ...exercises, HK.data.profile.exerciseNote].join("\n");
  }

  // При серверной интеграции можно заменить тело getAnswer вызовом собственного API.
  // Например: return await approvedServerClient.ask({ text: userText });
  // Секрет ключа остаётся на сервере; профиль передаётся только с явного согласия.
  async function getAnswer(userText, context = {}) {
    const query = normalize(typeof userText === "string" ? userText : "");
    if (!query) return { text: data.empty, suggestions: quickQuestions(context.profile) };
    if (medical.test(query)) return { text: data.medical, suggestions: [questionFor("trial"), questionFor("helmet"), questionFor("docs")] };

    const asksAboutMoscowSections = data.moscowSectionKeywords.some(keyword => query.includes(normalize(keyword)));
    const knownMoscowSectionQuestion = data.records.some(record => record.id.startsWith("moscow-") &&
      [...record.questions, ...record.synonyms].map(normalize).some(phrase => phrase && query.includes(phrase)));
    if (asksAboutMoscowSections && !knownMoscowSectionQuestion) {
      return { text: data.sectionFallback, suggestions: [] };
    }

    const ranked = rank(query);
    const { record, score } = ranked[0];
    if (score < 5.5) {
      const nearby = ranked.filter(item => item.score > 0).slice(0, 3).map(item => item.record.questions[0]);
      const suggestions = [...new Set([...quickQuestions(context.profile).slice(0, 1), ...nearby, ...quickQuestions(context.profile)])].slice(0, 4);
      return { text: data.fallback, suggestions, uncertain: true };
    }
    const asksExercises = /(?:^| )упражнен\S*(?: |$)/.test(query);
    const personal = (record.id === "improve" || record.id === "off-ice" || asksExercises) && profileAnswer(context.profile);
    return { text: personal || record.answer, suggestions: record.related.map(questionFor), link: record.link || (record.id === "cost" ? "cost" : undefined) };
  }

  HK.chat = {
    getAnswer,
    start() {
      const dialog = byId("chat-dialog");
      const launcher = byId("chat-open");
      const form = byId("chat-form");
      const input = byId("chat-question");
      const suggestions = byId("chat-suggestions");
      const log = byId("chat-log");
      const clear = byId("chat-clear");
      const status = byId("chat-status");
      byId("chat-avatar").append(HK.icon("helmet"));
      byId("chat-helper-note").textContent = data.helperNote;
      const key = "chatHistory";
      const limit = 40;
      const saved = HK.storage.get(key);
      let history = Array.isArray(saved) ? saved.filter(message => message &&
        ["user", "bot"].includes(message.role) && typeof message.text === "string").slice(-limit) : [];
      let session = 0;
      let busy = false;

      async function copy(text) {
        try {
          await navigator.clipboard.writeText(text);
          status.textContent = ui.copied;
          return;
        } catch {
          const previous = document.activeElement;
          const field = element("textarea", undefined, dialog);
          field.className = "chat-copy-buffer";
          field.value = text;
          field.readOnly = true;
          field.select();
          let copied = false;
          try { copied = document.execCommand("copy"); } catch { /* Буфер недоступен. */ }
          field.remove();
          previous?.focus();
          status.textContent = copied ? ui.copied : ui.copyFailed;
        }
      }

      function rememberQuestion(text) {
        const questions = HK.storage.get("unansweredQuestions", []);
        const identity = normalize(text) || text;
        if (questions.some(previous => (normalize(previous) || previous) === identity)) return;
        HK.storage.set("unansweredQuestions", [...questions, text].slice(-50));
        HK.comfort.refreshQuestions();
      }

      function messageNode(message) {
        const { role, text, link } = message;
        const node = element("div", undefined, log);
        node.className = "chat-message chat-" + role;
        element("strong", role === "user" ? "Вы" : "Помощник", node);
        element("p", text, node);
        if (role === "bot" && ["cost", "plan", "basics", "gear", "choose", "profile"].includes(link)) {
          const anchor = element("a", HK.data[link].title || document.querySelector('[data-route="' + link + '"] h1').textContent, node);
          anchor.href = "#/" + link;
          anchor.className = "source-link";
          anchor.addEventListener("click", () => dialog.close());
        }
        if (role === "bot") {
          const actions = element("div", undefined, node);
          actions.className = "actions chat-feedback";
          const useful = element("button", ui.useful, actions);
          const unhelpful = element("button", ui.unhelpful, actions);
          const copyButton = element("button", ui.copy, actions);
          for (const button of [useful, unhelpful, copyButton]) {
            button.type = "button";
            button.className = "chat-chip";
          }
          function syncRating() {
            useful.setAttribute("aria-pressed", String(message.rating === "useful"));
            unhelpful.setAttribute("aria-pressed", String(message.rating === "unhelpful"));
          }
          for (const [button, rating] of [[useful, "useful"], [unhelpful, "unhelpful"]]) {
            button.addEventListener("click", () => {
              message.rating = message.rating === rating ? undefined : rating;
              syncRating();
              HK.storage.set(key, history);
            });
          }
          syncRating();
          copyButton.addEventListener("click", () => copy(text));
        }
        return node;
      }

      function append(role, text, link) {
        const message = { role, text, link };
        if (!history.length) log.replaceChildren();
        history.push(message);
        if (history.length > limit) {
          history.shift();
          log.firstElementChild.remove();
        }
        HK.motion.enter(messageNode(message), 0, 6);
        HK.storage.set(key, history);
        clear.disabled = false;
        if (HK.anim?.enabled()) log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
        else log.scrollTop = log.scrollHeight;
      }

      function showSuggestions(questions) {
        suggestions.replaceChildren();
        const buttons = [];
        questions.forEach(question => {
          const button = element("button", question, suggestions);
          button.type = "button";
          button.className = "chat-chip";
          button.addEventListener("click", () => submit(question));
          buttons.push(button);
        });
        HK.anim?.stagger(buttons, 65);
      }

      async function submit(raw) {
        if (busy) return;
        const text = raw.trim().slice(0, input.maxLength);
        if (!text) {
          status.textContent = data.empty;
          input.focus();
          return;
        }
        busy = true;
        const initialSession = session;
        status.textContent = "";
        input.value = "";
        input.focus();
        append("user", text);
        try {
          const answer = await getAnswer(text, { profile: HK.storage.get("profile") });
          if (!HK.motion.reduced.matches && initialSession === session) {
            status.dataset.typing = "";
            status.textContent = data.typing;
            await new Promise(resolve => setTimeout(resolve, 800));
          }
          if (initialSession !== session) return;
          status.textContent = "";
          if (answer.uncertain) rememberQuestion(text);
          append("bot", answer.text, answer.link);
          showSuggestions(answer.suggestions);
        } catch {
          if (initialSession === session) status.textContent = data.failure;
        } finally {
          if (initialSession === session) {
            delete status.dataset.typing;
            busy = false;
          }
        }
      }

      function showIntro() {
        if (!history.length) {
          const intro = element("p", data.intro, log);
          intro.className = "chat-message chat-bot";
        }
      }

      history.forEach(messageNode);
      showIntro();
      showSuggestions(quickQuestions(HK.storage.get("profile")));
      clear.disabled = !history.length;

      if (HK.anim?.enabled()) window.setTimeout(() => launcher.classList.add("chat-launcher-ready"), 1500);

      launcher.addEventListener("click", () => {
        if (dialog.open) return;
        showSuggestions(quickQuestions(HK.storage.get("profile")));
        dialog.showModal();
        HK.motion.enter(dialog, 0, 10);
        launcher.setAttribute("aria-expanded", "true");
        byId("chat-title").focus();
        log.scrollTop = log.scrollHeight;
      });
      dialog.addEventListener("close", () => {
        launcher.setAttribute("aria-expanded", "false");
        launcher.focus();
      });
      byId("chat-plan-link").addEventListener("click", () => dialog.close());
      byId("chat-close").addEventListener("click", () => dialog.close());
      form.addEventListener("submit", event => {
        event.preventDefault();
        submit(input.value);
      });
      input.addEventListener("input", () => { status.textContent = ""; });
      clear.addEventListener("click", () => {
        if (!history.length || !window.confirm(data.clearConfirm)) return;
        delete status.dataset.typing;
        session += 1;
        busy = false;
        history = [];
        HK.storage.set(key, history);
        log.replaceChildren();
        showIntro();
        showSuggestions(quickQuestions(HK.storage.get("profile")));
        clear.disabled = true;
        status.textContent = data.cleared;
        input.focus();
      });
    }
  };
}());
