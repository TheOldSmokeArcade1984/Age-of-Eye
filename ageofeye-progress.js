/**
 * AGE OF EYE 1984 - GLOBAL PROGRESSION + LANGUAGE
 * Stato unificato di moduli, 12 nodi e lingua su tutte le schermate.
 * Hardened Storage & Unified Wipe.
 */
const AOE_PROGRESS = {
    STORAGE_KEY: 'ageOfEye_progress',
    LANG_KEY: 'ageOfEye_lang',
    PREFIX: 'aoe:v3:',
    LANGS: ['it', 'en', 'es', 'fr', 'de', 'ja', 'zh'],
    HUB_NODES: [
        'snake', 'pong', 'runner', 'dodge', 
        'breakout', 'racer', 'shooter', 'flappy', 
        'miner', 'orbit', 'stacker', 'memory'
    ],

    // Le vecchie versioni cancellavano interi prefissi. Anche il nuovo nome
    // deve restare fuori da "sa-", "knight" e "ageOfEye".
    read(key) {
        try { return localStorage.getItem(this.PREFIX + key); }
        catch { return null; }
    },

    write(key, value) {
        try {
            localStorage.setItem(this.PREFIX + key, value);
            return this.read(key) === String(value);
        } catch { return false; }
    },

    remove(key) {
        try {
            localStorage.removeItem(this.PREFIX + key);
            return localStorage.getItem(this.PREFIX + key) === null;
        } catch { return false; }
    },

    // Le chiavi esclusive si copiano una volta. Quelle condivise richiedono
    // il consenso nel menu. Non spostare o cancellare mai gli originali.
    copyLegacyCampaign() {
        if (this.read('migrated')) return;
        try {
            for (const key of [this.STORAGE_KEY, this.LANG_KEY, 'ageOfEye_memoryCities', 'ageOfEye_wiped']) {
                const value = localStorage.getItem(key);
                if (value !== null && this.read(key) === null && !this.write(key, value)) return;
            }
            this.write('migrated', '1');
        } catch { /* Memoria locale non disponibile. */ }
    },

    validTour(raw) {
        try {
            const s = JSON.parse(raw);
            if (!s || !Array.isArray(s.history) || s.history.length !== s.moveNumber ||
                s.moveNumber < 1 || s.moveNumber >= 100) return false;
            const cells = Array.from({ length: 10 }, () => Array(10).fill(0));
            let prev;
            for (const [i, cell] of s.history.entries()) {
                const { row, col } = cell;
                if (![row, col].every(n => Number.isInteger(n) && n >= 0 && n < 10) ||
                    cells[row][col] || (prev && Math.abs((prev.row-row)*(prev.col-col)) !== 2)) return false;
                cells[row][col] = i + 1;
                prev = cell;
            }
            return s.knightPos.row === prev.row && s.knightPos.col === prev.col &&
                JSON.stringify(s.board) === JSON.stringify(cells);
        } catch { return false; }
    },

    offerLegacyImport(lang) {
        if (this.read('importChoice')) return;
        const pending = [];
        try {
            const keys = this.HUB_NODES.map(n => 'sa-hi-' + n);
            for (const key of [...keys, 'knightTourBest', 'knightTourSave']) {
                if (this.read(key) !== null) continue;
                const value = localStorage.getItem(key);
                if (value === null) continue;
                if (key === 'knightTourSave' ? this.validTour(value) :
                    Number.isSafeInteger(Number(value)) && Number(value) > 0 &&
                    (key !== 'knightTourBest' || Number(value) <= 100)) {
                    pending.push([key, value]);
                }
            }
        } catch { return; }

        const text = this.storageText(lang);
        const accepted = pending.length > 0 && window.confirm(text.copy);
        if (accepted) {
            // Un altro tab può avere scritto un nuovo record durante la scelta.
            if (this.read('importChoice')) return;
            for (const [key, value] of pending) {
                if (this.read(key) === null && !this.write(key, value)) {
                    window.alert(text.error);
                    return;
                }
            }
        }
        if (!this.write('importChoice', accepted ? 'copied' : 'skip') && pending.length) {
            window.alert(text.error);
        }
    },

    // Lista esplicita, senza enumerare lo spazio condiviso dell’intero dominio.
    // Mantieni lingua e decisioni di migrazione per evitare il ripristino al riavvio.
    wipeAll(epilogue = false) {
        if (!this.write('migrated', '1') || !this.write('importChoice', 'skip')) return false;
        const keys = [this.STORAGE_KEY, 'ageOfEye_memoryCities', 'ageOfEye_wiped',
            'sa-mode', 'knightTourSave', 'knightTourBest', ...this.HUB_NODES.map(n => 'sa-hi-' + n)];
        return keys.every(key => this.remove(key)) &&
            (!epilogue || this.write('ageOfEye_wiped', 'true'));
    },

    storageText(lang) {
        const messages = {
            it: ['Copiare in Age of Eye i record e le partite precedenti? Potrebbero appartenere ad Arcade Collection o Knight’s Tour. Gli originali resteranno intatti.', 'Verranno cancellati solo i progressi di Age of Eye. Lingua e altri giochi resteranno invariati.', 'Operazione non completata. Controlla la memoria del browser e riprova.'],
            en: ['Copy previous scores and saves into Age of Eye? They may belong to Arcade Collection or Knight’s Tour. Originals will be kept.', 'Only Age of Eye progress will be erased. Language and other games will be kept.', 'Operation incomplete. Check browser storage and try again.'],
            es: ['¿Copiar las partidas y récords anteriores a Age of Eye? Pueden ser de Arcade Collection o Knight’s Tour. Se conservarán los originales.', 'Solo se borrará el progreso de Age of Eye. Se conservarán el idioma y los demás juegos.', 'Operación incompleta. Revisa el almacenamiento del navegador e inténtalo de nuevo.'],
            fr: ['Copier les records et sauvegardes dans Age of Eye ? Ils peuvent provenir de Arcade Collection ou Knight’s Tour. Les originaux seront conservés.', 'Seule la progression dans Age of Eye sera effacée. La langue et les autres jeux seront conservés.', 'Opération incomplète. Vérifiez le stockage du navigateur et réessayez.'],
            de: ['Alte Rekorde und Spielstände in Age of Eye kopieren? Sie könnten aus Arcade Collection oder Knight’s Tour stammen. Die Originale bleiben erhalten.', 'Nur der Fortschritt in Age of Eye wird gelöscht. Sprache und andere Spiele bleiben erhalten.', 'Vorgang unvollständig. Browserspeicher prüfen und erneut versuchen.'],
            ja: ['以前の記録とセーブデータを Age of Eye にコピーしますか？ Arcade Collection や Knight’s Tour のデータかもしれません。元のデータは残ります。', 'Age of Eye の進行状況だけを消去します。言語とほかのゲームには影響しません。', '処理が完了しませんでした。ブラウザーのストレージを確認して再試行してください。'],
            zh: ['将旧纪录和存档复制到 Age of Eye 吗？它们可能来自 Arcade Collection 或 Knight’s Tour。原始数据将保留。', '只清除 Age of Eye 的游戏进度。语言和其他游戏不受影响。', '操作未完成。请检查浏览器存储后重试。']
        };
        const [copy, scope, error] = messages[lang] || messages.en;
        return { copy, scope, error };
    },


    // Nota architetturale: 'memory' in STORAGE_KEY traccia il Protocollo 2 (Neon Specter),
  // mentre 'sa-hi-memory' in HUB_NODES traccia il Nodo Arcade 12 (Simon Memory).
  SCHEMA_VERSION: 3,
  get: function() {
      const defaults = { version: this.SCHEMA_VERSION, knight: false, memory: false, sector: false, coreUnlocked: false, epilogueSeen: false };
      try {
          const data = this.read(this.STORAGE_KEY);
          if (data) {
              const parsed = JSON.parse(data);
              return Object.assign({}, defaults, parsed, { version: this.SCHEMA_VERSION });
          }
      } catch (e) {
          console.warn("Errore di lettura storage:", e);
      }
      return defaults;
  },

    save: function(data) {
        try {
            return this.write(this.STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            console.warn("Errore di scrittura storage:", e);
        }
    },

    markComplete: function(moduleKey) {
        const data = this.get();
        if (data[moduleKey] !== undefined) {
            data[moduleKey] = true;
            if (data.knight && data.memory && data.sector) {
                data.coreUnlocked = true;
                console.log("CRITICAL: MODULES COMPLETED. AWAITING HUB NODES VERIFICATION.");
            }
            this.save(data);
        }
    },

    areAllHubNodesCompleted: function() {
        try {
            for (let node of this.HUB_NODES) {
                const score = Number(this.read('sa-hi-' + node));
                if (!Number.isFinite(score) || score < 10) return false;
            }
            return true;
        } catch (e) {
            return false;
        }
    },

    isCoreUnlocked: function() {
        const data = this.get();
        // Il nucleo richiede rigorosamente SIA i 3 moduli che i 12 nodi dell'hub
        return data.coreUnlocked && this.areAllHubNodesCompleted();
    },

    browserLang: function() {
        const sys = String(navigator.language || navigator.userLanguage || 'en').substring(0, 2).toLowerCase();
        return this.LANGS.includes(sys) ? sys : 'en';
    },

    getLang: function(supported) {
        const allowed = Array.isArray(supported) && supported.length ? supported : this.LANGS;
        let saved = null;
        try {
            saved = this.read(this.LANG_KEY);
        } catch (e) {}

        if (!saved || !this.LANGS.includes(saved)) {
            saved = this.browserLang();
            this.setLang(saved);
        }

        let display = saved;
        if (!allowed.includes(saved)) {
            display = allowed.includes('en') ? 'en' : allowed[0];
        }
        try { document.documentElement.lang = display; } catch (e) {}
        return display;
    },

    setLang: function(code) {
        const lang = this.LANGS.includes(code) ? code : 'en';
        try {
            this.write(this.LANG_KEY, lang);
        } catch (e) {}
        try {
            document.documentElement.lang = lang;
        } catch (e) {}
        return lang;
    }
};

AOE_PROGRESS.copyLegacyCampaign();
