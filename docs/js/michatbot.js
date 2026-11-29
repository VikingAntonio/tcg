/**
 * michatbot.js - AI Spirit Chatbot GLTF Vikingdev
 * Integrado con Gemini AI a través de Supabase Edge Function 'spirit-chat'.
 * Soporta consulta e instrucciones administrativas completas en admin.html
 * e interacción de solo consulta en vistas públicas.
 * Incluye modo voz (TTS - Text-to-Speech) opcional con lectura de respuestas.
 */

window.botConversationHistory = [];
window.selectedChatImageBase64 = null;
window.speechRecognitionInstance = null;

// Mobile / low-power detection. Kept as a single source of truth so the 3D
// viewers can pick conservative render settings on phones, which are prone to
// WebGL context loss (the brief black frame + white box symptom).
function isLowPowerDevice() {
    try {
        const ua = navigator.userAgent || '';
        const uaMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
        const smallScreen = window.matchMedia ? window.matchMedia('(max-width: 768px)').matches : window.innerWidth <= 768;
        // Only genuinely constrained RAM counts as low-power; core count is
        // unreliable (desktops/VMs often report few cores) and would wrongly
        // downgrade capable machines.
        const veryLowMemory = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2;
        return uaMobile || smallScreen || veryLowMemory;
    } catch (e) {
        return window.innerWidth <= 768;
    }
}
window.isLowPowerDevice = isLowPowerDevice;

// model-viewer 3.3.x sizes its WebGL drawing buffer from window.devicePixelRatio
// (x3 on most phones), so the 150px assistant really owns a 450px buffer and each
// resize reallocates it. On constrained GPUs that churn is what drops the context
// and leaves the white box. Capping the pixel ratio the library reads keeps the
// buffer ~4x smaller; CSS layout and visual sharpness are unaffected because the
// browser still rasterises at the real device ratio.
(function capPixelRatioFor3D() {
    try {
        if (!isLowPowerDevice()) return;
        const real = window.devicePixelRatio || 1;
        const cap = 1.5;
        if (real <= cap) return;
        Object.defineProperty(window, 'devicePixelRatio', {
            configurable: true,
            get: () => cap
        });
    } catch (e) {}
})();

// Conservative attributes applied to the corner (primary) viewer on phones so the
// GPU load stays low and the context is far less likely to be dropped.
function primaryViewerQualityAttrs() {
    if (!isLowPowerDevice()) {
        return 'shadow-intensity="1" environment-image="neutral" exposure="1" power-preference="high-performance" interpolation-decay="200"';
    }
    return 'shadow-intensity="0" environment-image="neutral" exposure="1" interpolation-decay="250"';
}
window.primaryViewerQualityAttrs = primaryViewerQualityAttrs;

// On phones the chat/detail overlays reuse the single corner viewer instead of
// spawning a second WebGL context for the same model. Duplicate contexts are the
// main cause of context loss (black flash + white box) on low-end devices.
function movePrimaryViewerTo(targetSelector) {
    const viewer = document.getElementById('michatbot-viewer');
    const target = document.querySelector(targetSelector);
    if (!viewer || !target) return false;
    target.appendChild(viewer);
    return true;
}

function returnPrimaryViewerHome() {
    const viewer = document.getElementById('michatbot-viewer');
    const home = document.getElementById('michatbot-model-container');
    if (!viewer || !home) return false;
    if (viewer.parentElement !== home) home.appendChild(viewer);
    return true;
}

window.movePrimaryViewerTo = movePrimaryViewerTo;
window.returnPrimaryViewerHome = returnPrimaryViewerHome;

// Explicitly free a model-viewer's WebGL context. Detaching the element or
// clearing its src is not enough: the context stays alive until the browser
// reclaims it, and phones allow only a handful of live contexts before they
// start dropping them (the white-box symptom).
function releaseModelViewerContext(el) {
    try {
        if (!el || !el.shadowRoot) return;
        const canvas = el.shadowRoot.querySelector('canvas');
        const gl = canvas && (canvas.getContext('webgl2') || canvas.getContext('webgl'));
        const ext = gl && gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
    } catch (e) {}
}
window.releaseModelViewerContext = releaseModelViewerContext;

// On phones the corner assistant uses the lightweight Three.js viewer
// (js/michatbot-mobile3d.js) instead of model-viewer: a single, cheaper WebGL
// context with on-demand rendering and DPR capping, which removes the white-box
// / context-loss problem. Desktop keeps model-viewer untouched.
function useMobile3D() {
    // En el modo sin conexión se fuerza el visor ligero en cualquier equipo: es
    // el único que está vendorizado y solo usa un contexto WebGL.
    const forced = !!window.MICHATBOT_FORCE_MOBILE3D;
    return !!(window.MichatbotMobile3D && window.MichatbotMobile3D.isSupported() && (forced || isLowPowerDevice()));
}
// True only once the mobile viewer actually exists. If its modules fail to load
// we fall back to model-viewer, so chat/detail must not try to move a viewer
// that was never created.
function useMobileViewer() {
    return useMobile3D() && window.MichatbotMobile3D.isCreated();
}
window.useMobile3D = useMobile3D;
window.useMobileViewer = useMobileViewer;

// Builds the corner assistant viewer with model-viewer (desktop, and the mobile
// fallback when the lightweight Three.js viewer could not start).
function buildCornerModelViewer(gltfUrl, forceRefresh) {
    const $modelContainer = $('#michatbot-model-container');
    const $viewer = $('#michatbot-viewer');
    // If the primary viewer is currently on loan to the chat/detail overlay,
    // never rebuild it (that would leave a duplicate #michatbot-viewer behind).
    const viewerIsOnLoan = $viewer.length && !$modelContainer.find('#michatbot-viewer').length;
    if (viewerIsOnLoan) {
        if ($viewer.attr('src') !== gltfUrl) $viewer.attr('src', gltfUrl);
    } else if (forceRefresh || !$viewer.length || $viewer.attr('src') !== gltfUrl) {
        // Release the outgoing viewer's GPU context before dropping its markup,
        // otherwise the discarded context lingers and phones run out of them.
        if ($viewer.length) releaseModelViewerContext($viewer[0]);
        $modelContainer.html(`
            <model-viewer
                id="michatbot-viewer"
                src="${gltfUrl}"
                auto-rotate
                camera-controls
                ${primaryViewerQualityAttrs()}
                interaction-prompt="none"
                camera-orbit="auto 75deg auto"
                field-of-view="auto"
                min-field-of-view="5deg"
                max-field-of-view="45deg"
                disable-zoom
                disable-pan
                bounds="tight"
                auto-rotate-delay="0"
                rotation-speed="0.5"
                loading="eager"
                reveal="auto"
                touch-action="pan-y"
                style="width: 100%; height: 100%; background-color: transparent !important;"
                oncontextmenu="return false;">
            </model-viewer>
        `);
    }
}

// Owner of the currently shown assistant (store id on public pages, user id in
// the panel). The cached spirit is scoped to it so browsing another store can
// never leave its assistant as the fallback here.
function spiritCacheOwnerId() {
    try {
        if (window.currentStoreId) {
            // El dueño mirando su propia tienda pública comparte la caché del
            // panel; un visitante usa una clave por tienda.
            const stored = localStorage.getItem('tcg_session');
            if (stored) {
                const session = JSON.parse(stored);
                if (session && String(session.id) === String(window.currentStoreId)) return 'user:' + window.currentStoreId;
            }
            return 'store:' + window.currentStoreId;
        }
        if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) return 'user:' + currentUser.id;
        const stored = localStorage.getItem('tcg_session');
        if (stored) {
            const session = JSON.parse(stored);
            if (session && session.id) return 'user:' + session.id;
        }
    } catch (e) {}
    return null;
}

// Helpers to get and set cached spirit instantly without delay
function getCachedSpirit(ownerId) {
    try {
        const cached = localStorage.getItem('viking_cached_spirit');
        if (!cached) return null;
        const owner = ownerId || spiritCacheOwnerId();
        const cachedOwner = localStorage.getItem('viking_cached_spirit_owner');
        if (owner && cachedOwner && String(owner) !== String(cachedOwner)) return null;
        return JSON.parse(cached);
    } catch (e) {
        return null;
    }
}

function setCachedSpirit(spirit, ownerId) {
    if (!spirit) return;
    try {
        localStorage.setItem('viking_cached_spirit', JSON.stringify(spirit));
        const owner = ownerId || spiritCacheOwnerId();
        if (owner) localStorage.setItem('viking_cached_spirit_owner', owner);
    } catch (e) {}
}

// Drops a cached assistant that belongs to another account/store. Called once
// the owner is known (on public pages `currentStoreId` arrives after the first
// paint) so the corner never keeps the previous store's model.
function discardStaleCachedSpirit() {
    if (!window.__currentSpiritFromCache || !window.currentSpirit) return false;
    if (window.currentSpirit !== window.__cachedSpiritRef) return false;
    if (!spiritCacheOwnerId() || getCachedSpirit()) return false;

    window.currentSpirit = null;
    window.__cachedSpiritRef = null;
    window.__currentSpiritFromCache = false;

    const $container = $('#michatbot-model-container');
    const $viewer = $('#michatbot-viewer');
    if ($viewer.length && $container.find('#michatbot-viewer').length) {
        releaseModelViewerContext($viewer[0]);
        $container.empty();
    }
    return true;
}

// Reintentos acotados cuando todavía no hay asistente (antes reintentaba cada
// 2 s para siempre, martilleando la BD en tiendas sin asistentes públicos).
let spiritLookupRetries = 0;

// Lee el asistente seleccionado de la BD (tienda pública o usuario logueado).
// Devuelve null si no hay sesión o si la consulta falla.
async function lookupSpiritFromDb() {
    if (typeof _supabase === 'undefined') return null;
    try {
        const isPublicSpace = window.location.pathname.includes('public.html') || !!window.currentStoreId;

        if (isPublicSpace && window.currentStoreId) {
            const { data: userRow, error } = await _supabase.from('usuarios').select('selected_spirit_id').eq('id', window.currentStoreId).maybeSingle();
            // A read error is not "this store has no assistant": returning a
            // random public spirit here is what used to swap the chosen model
            // for an old one. Keep the cached spirit and retry instead.
            if (error) return null;
            if (userRow?.selected_spirit_id) {
                const { data: spirit, error: spiritError } = await _supabase.from('spirits').select('*').eq('id', userRow.selected_spirit_id).maybeSingle();
                if (spiritError) return null;
                if (spirit) return spirit;
            }
        } else {
            let sessionUser = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : null;
            if (!sessionUser) { const stored = localStorage.getItem('tcg_session'); if (stored) sessionUser = JSON.parse(stored); }
            if (sessionUser) {
                const { data: userRow, error } = await _supabase.from('usuarios').select('selected_spirit_id').eq('id', sessionUser.id).maybeSingle();
                if (error) return null;
                if (userRow?.selected_spirit_id) {
                    const { data: spirit, error: spiritError } = await _supabase.from('spirits').select('*').eq('id', userRow.selected_spirit_id).maybeSingle();
                    if (spiritError) return null;
                    if (spirit) return spirit;
                }
            }
        }

        // Only reached when there is no user context or the user never picked
        // an assistant, never when reading the selection failed.
        const { data, error } = await _supabase.from('spirits').select('*').eq('is_public', true).limit(1).maybeSingle();
        return error ? null : (data || null);
    } catch (e) {
        return null;
    }
}

// Cambia el modelo del visor de la esquina sin reconstruirlo. Reintenta hasta
// que el visor móvil (asíncrono) exista.
function refreshCornerModelUrl(url, attempt = 0) {
    if (useMobile3D() && window.MichatbotMobile3D && window.MichatbotMobile3D.isCreated()) {
        window.MichatbotMobile3D.setModel(url);
        return;
    }
    const viewer = document.getElementById('michatbot-viewer');
    if (viewer) {
        if (viewer.getAttribute('src') !== url) viewer.setAttribute('src', url);
        return;
    }
    if (attempt < 10) setTimeout(() => refreshCornerModelUrl(url, attempt + 1), 300);
}

// Revalida el asistente elegido y actualiza el visor ya montado. Se usa al
// iniciar, al volver con el botón atrás (bfcache) y al recuperar red o foco:
// así una lectura fallida no deja el modelo de una sesión anterior pegado.
let spiritRevalidateInFlight = null;
let spiritRevalidateRetries = 0;
let lastSpiritRevalidateAt = 0;

function scheduleSpiritRetry() {
    if (spiritRevalidateRetries >= 4 || document.hidden) return;
    const delays = [2000, 5000, 10000, 20000];
    const delay = delays[spiritRevalidateRetries] || 20000;
    spiritRevalidateRetries++;
    setTimeout(() => {
        if (!document.hidden) revalidateSpiritFromDb({ force: true });
    }, delay);
}

async function revalidateSpiritFromDb(opts = {}) {
    if (document.body && document.body.getAttribute('data-chatbot') === 'off') return null;
    const force = !!opts.force;
    const minInterval = typeof opts.minInterval === 'number' ? opts.minInterval : 30000;
    if (!force && Date.now() - lastSpiritRevalidateAt < minInterval) return window.currentSpirit || null;
    if (spiritRevalidateInFlight) return spiritRevalidateInFlight;

    lastSpiritRevalidateAt = Date.now();
    spiritRevalidateInFlight = (async () => {
        const fresh = await lookupSpiritFromDb();
        if (!fresh || !fresh.gltf_url) {
            scheduleSpiritRetry();
            return null;
        }
        spiritRevalidateRetries = 0;
        const old = window.currentSpirit;
        const changed = !old || String(old.id) !== String(fresh.id) || old.gltf_url !== fresh.gltf_url;
        window.currentSpirit = fresh;
        window.__currentSpiritFromCache = false;
        window.__cachedSpiritRef = null;
        setCachedSpirit(fresh);
        if (changed) refreshCornerModelUrl(fresh.gltf_url);
        return fresh;
    })().finally(() => { spiritRevalidateInFlight = null; });
    return spiritRevalidateInFlight;
}
window.revalidateSpiritFromDb = revalidateSpiritFromDb;

if (!window.currentSpirit) {
    const cached = getCachedSpirit();
    if (cached && cached.gltf_url) {
        window.currentSpirit = cached;
        window.__cachedSpiritRef = cached;
        window.__currentSpiritFromCache = true;
    }
}

/**
 * Proactive AI Assistant System V1.0
 * Evaluates real-time user context with Gemini AI to trigger dynamic, relevant
 * proactive notifications via speech bubble without opening the chat modal.
 */
window.ProactiveAssistant = {
    historyKey: 'viking_proactive_history',
    cooldownMs: 12000, // 12-second minimum interval between proactive AI checks
    lastCheckTime: 0,
    debounceTimers: {},

    getHistory: function() {
        try {
            const stored = localStorage.getItem(this.historyKey);
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            return [];
        }
    },

    saveHistoryId: function(notificationId) {
        if (!notificationId) return;
        const history = this.getHistory();
        if (!history.includes(notificationId)) {
            history.push(notificationId);
            // Limit stored history to last 200 IDs
            if (history.length > 200) history.shift();
            try {
                localStorage.setItem(this.historyKey, JSON.stringify(history));
            } catch (e) {}
        }
    },

    clearHistory: function() {
        try {
            localStorage.removeItem(this.historyKey);
        } catch (e) {}
    },

    trigger: function(eventType, eventDetails = {}, debounceMs = 1500) {
        if (window.botInstance && window.botInstance.isMuted) return;

        // Debounce frequent rapid triggers of the same event
        if (this.debounceTimers[eventType]) {
            clearTimeout(this.debounceTimers[eventType]);
        }

        this.debounceTimers[eventType] = setTimeout(() => {
            this._executeTrigger(eventType, eventDetails);
        }, debounceMs);
    },

    _executeTrigger: async function(eventType, eventDetails) {
        const now = Date.now();
        if (now - this.lastCheckTime < this.cooldownMs) {
            return;
        }
        this.lastCheckTime = now;

        if (typeof _supabase === 'undefined') return;

        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        const historyIds = this.getHistory();
        const isAdmin = checkIsAdminSession();
        const activeStoreId = getActiveStoreId();

        const contextPayload = {
            page: currentPage,
            event_type: eventType,
            event_details: eventDetails,
            history_ids: historyIds
        };

        try {
            const { data, error } = await _supabase.functions.invoke('spirit-chat', {
                body: {
                    is_proactive: true,
                    proactive_context: contextPayload,
                    is_admin: isAdmin,
                    store_id: activeStoreId
                }
            });

            if (error) {
                console.warn("Proactive Assistant function error:", error);
                return;
            }

            if (data && data.should_notify && data.message) {
                const notifId = data.notification_id || `notif_${eventType}_${Date.now()}`;

                // Ensure notification was not already shown in history
                if (!historyIds.includes(notifId)) {
                    this.saveHistoryId(notifId);
                    const cleanMsg = removeEmojis(data.message);
                    window.botInstance.say(cleanMsg, 7000, !!data.is_persistent);
                }
            }
        } catch (e) {
            console.warn("Proactive Assistant trigger error:", e);
        }
    }
};

// Global bot instance
window.botInstance = {
    isMuted: localStorage.getItem('michatbot_muted') === 'true',
    isVoiceEnabled: localStorage.getItem('michatbot_voice') === 'true',
    personajesVoces: {
        hombreAdulto: {
            vozKeywords: ["jorge", "pablo", "raul", "enrique", "alvaro", "carlos", "diego", "manuel", "miguel", "male", "charon"],
            gender: "male",
            pitch: 0.92,
            rate: 1.02
        },
        mujerAdulta: {
            vozKeywords: ["helena", "sabina", "monica", "paloma", "lucia", "marta", "laura", "victoria", "sol", "female", "kore", "zira", "rosa"],
            gender: "female",
            pitch: 1.12,
            rate: 1.05
        },
        niño: {
            vozKeywords: ["child", "boy", "kid", "infantil", "young", "chiquit", "puck"],
            gender: "boy",
            pitch: 1.30,
            rate: 1.10
        },
        niña: {
            vozKeywords: ["child", "girl", "kid", "infantil", "young", "leda", "sweet"],
            gender: "girl",
            pitch: 1.35,
            rate: 1.12
        }
    },
    speak: function(text) {
        if (!this.isVoiceEnabled || !('speechSynthesis' in window) || !text) return;
        try {
            window.speechSynthesis.cancel();
            const cleanText = text
                .replace(/[*_#`~]/g, '')
                .replace(/https?:\/\/\S+/g, '')
                .replace(/([.?!])\s+/g, '$1|')
                .trim();

            if (!cleanText) return;

            const voiceType = (window.currentSpirit && window.currentSpirit.voice_type) || 'hombreAdulto';
            const profile = this.personajesVoces[voiceType] || this.personajesVoces.hombreAdulto;

            const voices = window.speechSynthesis.getVoices();
            const esVoices = voices.filter(v => v.lang.toLowerCase().startsWith('es'));

            let selectedVoice = null;

            // 1. Try keyword match from profile voiceKeywords
            if (esVoices.length > 0) {
                for (const kw of profile.vozKeywords) {
                    const match = esVoices.find(v => v.name.toLowerCase().includes(kw));
                    if (match) {
                        selectedVoice = match;
                        break;
                    }
                }

                // 2. Gender specific fallback
                if (!selectedVoice) {
                    if (voiceType === 'mujerAdulta' || voiceType === 'niña') {
                        selectedVoice = esVoices.find(v => /female|mujer|femenin|monica|helena|lucia|marta/i.test(v.name));
                    } else if (voiceType === 'hombreAdulto' || voiceType === 'niño') {
                        selectedVoice = esVoices.find(v => /male|hombre|masculin|jorge|pablo|carlos/i.test(v.name));
                    }
                }

                // 3. Natural/Google/Microsoft high quality Spanish voice fallback
                if (!selectedVoice) {
                    selectedVoice = esVoices.find(v => /google|natural|online|multilingual/i.test(v.name.toLowerCase()));
                }

                if (!selectedVoice && esVoices.length > 0) {
                    selectedVoice = esVoices[0];
                }
            }

            // Speak sentence-by-sentence or as a whole utterance
            const sentences = cleanText.split('|').map(s => s.trim()).filter(Boolean);
            sentences.forEach((sentence, idx) => {
                const utterance = new SpeechSynthesisUtterance(sentence);
                utterance.lang = 'es-ES';
                utterance.pitch = profile.pitch;
                utterance.rate = profile.rate;
                if (selectedVoice) utterance.voice = selectedVoice;
                window.speechSynthesis.speak(utterance);
            });
        } catch (e) {
            console.warn("Error en síntesis de voz:", e);
        }
    },
    say: function(text, duration = 5000, isPersistent = false) {
        if (!text) return;
        if (!this.isMuted) {
            const $bubble = $('#michatbot-bubble');
            const $chatGltfBubble = $('#chat-gltf-bubble');
            const cleanText = text.replace(/[*_#`~]/g, '').trim();
            const shortText = cleanText.length > 120 ? cleanText.substring(0, 117) + '...' : cleanText;

            if ($bubble.length) {
                $bubble.find('.bubble-text').text(shortText);
                $bubble.stop(true, true).fadeIn(300);
            }
            if ($chatGltfBubble.length) {
                $chatGltfBubble.text(shortText).stop(true, true).fadeIn(300);
            }

            if (window.bubbleTimeout) clearTimeout(window.bubbleTimeout);

            if (isPersistent) {
                window.isBotBubblePersistent = true;
            } else {
                window.isBotBubblePersistent = false;
                window.bubbleTimeout = setTimeout(() => {
                    if (!window.isBotBubblePersistent) {
                        if ($bubble.length) $bubble.fadeOut(300);
                        if ($chatGltfBubble.length) $chatGltfBubble.fadeOut(300);
                    }
                }, duration);
            }
        }
        if (this.isVoiceEnabled) {
            this.speak(text);
        }
    },
    setScale: function(scale, persist) {
        const value = Math.min(2.5, Math.max(0.5, parseFloat(scale) || 1));
        this.scale = value;
        if (persist !== false) {
            try { localStorage.setItem('michatbot_scale', String(value)); } catch (e) {}
        }
        // Coalesce to one size change per animation frame. A drag fires dozens of
        // `input` events per second and each one makes model-viewer reallocate its
        // WebGL drawing buffer, which is what exhausts GPU memory on phones.
        if (this._scaleRaf) return;
        this._scaleRaf = requestAnimationFrame(() => {
            this._scaleRaf = null;
            const $wrapper = $('#companion-wrapper');
            if ($wrapper.length) {
                const size = 150 * this.scale;
                $wrapper.css({ width: size + 'px', height: size + 'px' });
            }
        });
    },
    toggleMute: function() {
        this.isMuted = !this.isMuted;
        localStorage.setItem('michatbot_muted', this.isMuted);
        this.updateMuteUI();
        if (this.isMuted) $('#michatbot-bubble').fadeOut(200);
        else this.say("Burbuja activada");
    },
    toggleVoice: function() {
        this.isVoiceEnabled = !this.isVoiceEnabled;
        localStorage.setItem('michatbot_voice', this.isVoiceEnabled);
        this.updateVoiceUI();
        if (this.isVoiceEnabled) {
            this.speak("Voz activada");
        } else if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
    },
    updateMuteUI: function() {
        const iconClass = this.isMuted ? 'fas fa-eye-slash' : 'fas fa-eye';
        const text = this.isMuted ? 'Mostrar Burbuja' : 'Ocultar Burbuja';
        $('#michatbot-opt-mute').html(`<i class="${iconClass}"></i> ${text}`);
    },
    updateVoiceUI: function() {
        const iconClass = this.isVoiceEnabled ? 'fas fa-volume-up' : 'fas fa-volume-mute';
        const text = this.isVoiceEnabled ? 'Desactivar Voz' : 'Activar Voz';
        $('#michatbot-opt-voice').html(`<i class="${iconClass}"></i> ${text}`);

        const $chatVoiceBtn = $('#michatbot-chat-voice-toggle');
        if ($chatVoiceBtn.length) {
            if (this.isVoiceEnabled) {
                $chatVoiceBtn.css('color', '#38bdf8').attr('title', 'Voz activada (Clic para silenciar)');
            } else {
                $chatVoiceBtn.css('color', '#94a3b8').attr('title', 'Voz desactivada (Clic para activar)');
            }
        }
    },
    setContext: function(view) {
        console.log("Chatbot context set to:", view);
    },
    saySequence: function(messages) {
        console.log("Chatbot saySequence called:", messages);
    },
    fetchDetailedCardInfo: function(name) {
        console.log("Chatbot fetchDetailedCardInfo called for:", name);
    }
};

// Ensure speech voices are loaded
if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
    };
}

async function initMichatbot(forceRefresh = false) {
    // El asistente 3D solo debe vivir en el panel autenticado (admin.html) y en
    // el link público (public.html). Las vistas de acceso ponen data-chatbot="off".
    if (document.body && document.body.getAttribute('data-chatbot') === 'off') {
        return;
    }

    console.log("Iniciando Michatbot V6.1...");

    if ($('#companion-wrapper').length && !$('#michatbot-model-container').length) {
        $('#companion-wrapper').remove();
    }

    if (!$('#michatbot-styles').length) {
        $('head').append(`
            <style id="michatbot-styles">
                @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700&display=swap');

                #companion-wrapper {
                    position: fixed;
                    bottom: 20px;
                    left: 20px;
                    z-index: 999999999;
                    width: 150px;
                    height: 150px;
                    touch-action: none;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent !important;
                }

                #michatbot-model-container {
                    width: 100%;
                    height: 100%;
                    background: transparent !important;
                }

                #michatbot-model-container model-viewer,
                #chat-gltf-viewer-wrapper model-viewer,
                #michatbot-detail-viewer-container model-viewer {
                    background-color: transparent !important;
                    background: transparent !important;
                    --poster-color: transparent !important;
                    outline: none !important;
                }

                #michatbot-drag-handle {
                    position: absolute;
                    top: 8px;
                    left: 0;
                    background: rgba(15, 23, 42, 0.9);
                    color: #38bdf8;
                    width: 34px;
                    height: 34px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: grab;
                    z-index: 20;
                    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.7);
                    opacity: 0.85;
                    border: 1px solid rgba(56, 189, 248, 0.3);
                    pointer-events: auto;
                    transition: transform 0.2s ease, background 0.2s ease;
                }

                #michatbot-drag-handle:hover {
                    transform: scale(1.1);
                    background: rgba(30, 41, 59, 0.95);
                }

                #michatbot-bubble {
                    position: absolute;
                    bottom: 92%;
                    left: 50%;
                    transform: translateX(-50%);
                    background: rgba(15, 23, 42, 0.92);
                    backdrop-filter: blur(12px);
                    color: #f1f5f9;
                    padding: 8px 20px;
                    border-radius: 20px;
                    font-family: 'Montserrat', sans-serif;
                    font-size: 0.82rem;
                    min-width: 180px;
                    max-width: 320px;
                    text-align: center;
                    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8), 0 0 15px rgba(56, 189, 248, 0.2);
                    display: none;
                    pointer-events: none;
                    z-index: 15;
                    border: 1px solid rgba(56, 189, 248, 0.3);
                }

                #michatbot-menu {
                    display: none;
                    position: absolute;
                    bottom: 100%;
                    left: 0;
                    background: rgba(15, 23, 42, 0.95);
                    backdrop-filter: blur(16px);
                    border-radius: 18px;
                    padding: 8px;
                    min-width: 210px;
                    border: 1px solid rgba(255, 255, 255, 0.15);
                    margin-bottom: 15px;
                    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.9);
                    z-index: 10;
                }
                .michatbot-menu-item {
                    color: #e2e8f0;
                    padding: 10px 16px;
                    cursor: pointer;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-family: 'Montserrat', sans-serif;
                    font-size: 0.8rem;
                    font-weight: 500;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    transition: background 0.2s ease, color 0.2s ease;
                }
                .michatbot-menu-item:hover {
                    background: rgba(56, 189, 248, 0.15);
                    color: #38bdf8;
                }

                #michatbot-chat-container {
                    display: none;
                    position: fixed;
                    bottom: 25px;
                    right: 25px;
                    width: 390px;
                    height: 620px;
                    max-height: 85vh;
                    background: rgba(10, 15, 28, 0.94);
                    backdrop-filter: blur(25px);
                    -webkit-backdrop-filter: blur(25px);
                    border-radius: 28px;
                    box-shadow: 0 25px 80px rgba(0, 0, 0, 0.85), 0 0 30px rgba(56, 189, 248, 0.12);
                    z-index: 2000000000;
                    border: 1px solid rgba(255, 255, 255, 0.12);
                    flex-direction: column;
                    overflow: hidden;
                    font-family: 'Montserrat', sans-serif;
                    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                }

                @media (max-width: 640px) {
                    #michatbot-chat-container {
                        bottom: 0 !important;
                        right: 0 !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100vw !important;
                        height: 100dvh !important;
                        max-height: 100dvh !important;
                        border-radius: 0 !important;
                        border: none !important;
                    }
                }

                .chat-header {
                    padding: 16px 20px;
                    background: linear-gradient(180deg, rgba(30, 41, 59, 0.6) 0%, rgba(15, 23, 42, 0.4) 100%);
                    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .chat-header-title {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                #chat-gltf-stage {
                    width: 100%;
                    height: 170px;
                    position: relative;
                    background: radial-gradient(circle at center, rgba(56, 189, 248, 0.18) 0%, rgba(15, 23, 42, 0.75) 80%);
                    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                    flex-shrink: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                }

                @media (max-width: 640px) {
                    #chat-gltf-stage {
                        height: 135px;
                    }
                }

                #chat-gltf-stage model-viewer {
                    width: 100%;
                    height: 100%;
                    background: transparent;
                }

                #chat-gltf-bubble {
                    position: absolute;
                    top: 10px;
                    right: 12px;
                    left: 12px;
                    background: rgba(15, 23, 42, 0.92);
                    backdrop-filter: blur(10px);
                    border: 1px solid rgba(56, 189, 248, 0.4);
                    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.5), 0 0 12px rgba(56, 189, 248, 0.25);
                    border-radius: 16px;
                    padding: 8px 14px;
                    color: #38bdf8;
                    font-size: 0.78rem;
                    font-weight: 600;
                    text-align: center;
                    z-index: 10;
                    display: none;
                    pointer-events: none;
                }

                .chat-status-indicator {
                    width: 9px;
                    height: 9px;
                    background: #22c55e;
                    border-radius: 50%;
                    box-shadow: 0 0 8px #22c55e;
                    display: inline-block;
                    margin-left: 6px;
                }

                .chat-header-controls {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .chat-voice-toggle-btn {
                    cursor: pointer;
                    width: 34px;
                    height: 34px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.06);
                    color: #94a3b8;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 1rem;
                    transition: background 0.2s ease, color 0.2s ease;
                }

                .chat-voice-toggle-btn:hover {
                    background: rgba(56, 189, 248, 0.2);
                    color: #38bdf8;
                }

                .chat-close-btn {
                    cursor: pointer;
                    width: 34px;
                    height: 34px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.06);
                    color: #94a3b8;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 1.1rem;
                    transition: background 0.2s ease, color 0.2s ease;
                }

                .chat-close-btn:hover {
                    background: rgba(239, 68, 68, 0.2);
                    color: #ef4444;
                }

                .chat-messages {
                    flex: 1 1 auto;
                    min-height: 0;
                    overflow-y: auto;
                    padding: 18px 16px;
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                    scroll-behavior: smooth;
                }

                .chat-messages::-webkit-scrollbar {
                    width: 5px;
                }

                .chat-messages::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.15);
                    border-radius: 10px;
                }

                .msg-user {
                    align-self: flex-end;
                    background: linear-gradient(135deg, #0284c7 0%, #4f46e5 100%);
                    color: #ffffff;
                    padding: 12px 18px;
                    border-radius: 20px 20px 4px 20px;
                    max-width: 82%;
                    font-size: 0.88rem;
                    line-height: 1.45;
                    word-wrap: break-word;
                    white-space: pre-wrap;
                    word-break: break-word;
                    box-shadow: 0 4px 15px rgba(2, 132, 199, 0.25);
                }

                .msg-user img {
                    max-width: 100%;
                    border-radius: 12px;
                    margin-bottom: 8px;
                    display: block;
                }

                .msg-bot {
                    align-self: flex-start;
                    background: rgba(30, 41, 59, 0.7);
                    color: #f1f5f9;
                    padding: 14px 18px;
                    border-radius: 20px 20px 20px 4px;
                    max-width: 88%;
                    font-size: 0.88rem;
                    line-height: 1.5;
                    word-wrap: break-word;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    box-shadow: 0 4px 18px rgba(0, 0, 0, 0.3);
                }

                .msg-bot strong {
                    color: #38bdf8;
                }

                .msg-bot-loading {
                    align-self: flex-start;
                    background: rgba(30, 41, 59, 0.5);
                    color: #38bdf8;
                    padding: 12px 18px;
                    border-radius: 20px;
                    font-size: 0.85rem;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    border: 1px solid rgba(56, 189, 248, 0.2);
                }

                /* Image Attachment Preview Box */
                #michatbot-image-preview-container {
                    display: none;
                    padding: 8px 16px;
                    background: rgba(15, 23, 42, 0.8);
                    border-top: 1px solid rgba(255, 255, 255, 0.08);
                    align-items: center;
                    gap: 12px;
                }

                #michatbot-image-preview-container img {
                    width: 48px;
                    height: 48px;
                    object-fit: cover;
                    border-radius: 8px;
                    border: 1px solid rgba(56, 189, 248, 0.4);
                }

                #michatbot-remove-image-btn {
                    color: #ef4444;
                    cursor: pointer;
                    font-size: 1rem;
                }

                .chat-footer {
                    padding: 12px 16px;
                    background: rgba(15, 23, 42, 0.95);
                    border-top: 1px solid rgba(255, 255, 255, 0.12);
                    flex-shrink: 0;
                    position: relative;
                    z-index: 10;
                }

                .chat-input-wrapper {
                    display: flex;
                    background: rgba(30, 41, 59, 0.7);
                    border-radius: 30px;
                    padding: 6px 6px 6px 14px;
                    border: 1px solid rgba(255, 255, 255, 0.12);
                    align-items: center;
                    gap: 8px;
                    transition: border-color 0.2s ease;
                }

                .chat-input-wrapper:focus-within {
                    border-color: #38bdf8;
                    box-shadow: 0 0 12px rgba(56, 189, 248, 0.2);
                }

                .chat-action-btn {
                    color: #94a3b8;
                    cursor: pointer;
                    font-size: 1.1rem;
                    padding: 4px 6px;
                    transition: color 0.2s ease;
                }

                .chat-action-btn:hover {
                    color: #38bdf8;
                }

                .chat-action-btn.recording {
                    color: #ef4444;
                    animation: micPulse 1.2s infinite;
                }

                @keyframes micPulse {
                    0% { transform: scale(1); }
                    50% { transform: scale(1.2); }
                    100% { transform: scale(1); }
                }

                .chat-input-wrapper textarea {
                    flex: 1;
                    background: transparent;
                    border: none;
                    color: #f8fafc;
                    outline: none;
                    font-family: 'Montserrat', sans-serif;
                    font-size: 0.88rem;
                    resize: none;
                    rows: 1;
                    max-height: 120px;
                    line-height: 1.35;
                    padding: 4px 0;
                    margin: 0;
                    overflow-y: auto;
                    box-sizing: border-box;
                }

                .chat-input-wrapper textarea::placeholder {
                    color: #64748b;
                }

                .chat-send-btn {
                    width: 38px;
                    height: 38px;
                    border-radius: 50%;
                    background: transparent;
                    color: #94a3b8;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    border: none;
                    box-shadow: none;
                    font-size: 1.1rem;
                    transition: color 0.2s ease, transform 0.2s ease;
                }

                .chat-send-btn:hover, .chat-send-btn:active {
                    color: #38bdf8;
                    transform: scale(1.1);
                    background: transparent;
                    box-shadow: none;
                }

                .chat-send-btn i {
                    font-size: 1.1rem;
                    transform: translateX(1px);
                }

                .michatbot-dragging-active { user-select: none !important; -webkit-user-select: none !important; }

                /* Drag & Drop Overlay Animation */
                #michatbot-drop-overlay {
                    display: none;
                    position: absolute;
                    top: 12px;
                    left: 12px;
                    right: 12px;
                    bottom: 12px;
                    background: linear-gradient(135deg, rgba(14, 165, 233, 0.94), rgba(2, 132, 199, 0.94));
                    backdrop-filter: blur(8px);
                    -webkit-backdrop-filter: blur(8px);
                    border: 3px dashed rgba(255, 255, 255, 0.9);
                    border-radius: 22px;
                    z-index: 1000;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    color: #ffffff;
                    pointer-events: none;
                    box-shadow: 0 15px 40px rgba(0, 0, 0, 0.6), inset 0 0 25px rgba(255, 255, 255, 0.2);
                    animation: michatbotDropPulse 1.4s infinite alternate ease-in-out;
                }

                @keyframes michatbotDropPulse {
                    from { border-color: rgba(255, 255, 255, 0.75); transform: scale(0.985); }
                    to { border-color: #ffffff; transform: scale(1); }
                }

                #michatbot-drop-overlay i {
                    font-size: 3.8rem;
                    margin-bottom: 14px;
                    filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.35));
                }

                #michatbot-drop-overlay span {
                    font-size: 1.3rem;
                    font-weight: 700;
                    letter-spacing: 0.5px;
                    text-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
                }

                /* Ver Detalle Popup Responsive Styles */
                #michatbot-detail-overlay {
                    display: none;
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.98);
                    z-index: 1000000000;
                    align-items: center;
                    justify-content: center;
                    flex-direction: column;
                    font-family: 'Montserrat', sans-serif;
                    box-sizing: border-box;
                    padding: 20px;
                }

                #close-michatbot-detail {
                    position: absolute;
                    top: 20px;
                    right: 20px;
                    width: 48px;
                    height: 48px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.15);
                    color: white;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 2rem;
                    line-height: 1;
                    cursor: pointer;
                    z-index: 1000000005;
                    transition: background 0.3s ease, transform 0.2s ease;
                    user-select: none;
                    -webkit-tap-highlight-color: transparent;
                }

                #close-michatbot-detail:hover, #close-michatbot-detail:active {
                    background: rgba(255, 255, 255, 0.3);
                    transform: scale(1.05);
                }

                #michatbot-detail-viewer-container {
                    width: 90%;
                    height: 60%;
                    max-width: 900px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto;
                    position: relative;
                }

                #michatbot-detail-name {
                    color: white;
                    margin-top: 24px;
                    font-size: clamp(1.4rem, 4vw, 2.2rem);
                    font-weight: 300;
                    letter-spacing: 3px;
                    text-transform: uppercase;
                    text-align: center;
                    width: 100%;
                    max-width: 90%;
                    word-wrap: break-word;
                    overflow-wrap: break-word;
                    line-height: 1.3;
                }

                @media (max-width: 640px) {
                    #michatbot-detail-viewer-container {
                        height: 50%;
                        width: 95%;
                    }
                    #close-michatbot-detail {
                        top: 15px;
                        right: 15px;
                        width: 44px;
                        height: 44px;
                        font-size: 1.8rem;
                    }
                }
            </style>
        `);
    }

    if (!$('#companion-wrapper').length) {
        $('body').append(`
            <div id="companion-wrapper">
                <div id="michatbot-drag-handle" title="Desplazar"><i class="fas fa-arrows-alt"></i></div>
                <div id="michatbot-bubble"><span class="bubble-text">¡Hola!</span></div>
                <div id="michatbot-model-container" style="width: 100%; height: 100%;"></div>

                <div id="michatbot-menu">
                    <div class="michatbot-menu-item" id="michatbot-opt-chat"><i class="fas fa-comment-dots"></i> Chatear</div>
                    <div class="michatbot-menu-item" id="michatbot-opt-voice"></div>
                    <div class="michatbot-menu-item" id="michatbot-opt-mute"></div>
                    <div class="michatbot-menu-item" id="michatbot-opt-play-duel"><i class="fas fa-gamepad"></i> Jugar</div>
                    <div class="michatbot-menu-item" id="michatbot-opt-play"><i class="fas fa-bolt"></i> Hora del duelo</div>
                    <div class="michatbot-menu-item" id="michatbot-opt-detail"><i class="fas fa-search-plus"></i> Ver Detalle</div>
                    <div id="michatbot-resize-control" style="padding: 10px 16px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; gap: 12px;">
                        <input type="range" id="michatbot-scale-slider" min="0.5" max="2.5" step="0.1" value="1.0" style="flex: 1; accent-color: #38bdf8;">
                    </div>
                </div>
            </div>
        `);
        window.botInstance.updateMuteUI();
        window.botInstance.updateVoiceUI();
        makeMichatbotDraggable();
    }

    if (!$('#michatbot-chat-container').length) {
        $('body').append(`
            <div id="michatbot-chat-container">
                <div id="michatbot-drop-overlay">
                    <i class="fas fa-cloud-upload-alt"></i>
                    <span>Suelta tu imagen aquí</span>
                </div>
                <div class="chat-header">
                    <div class="chat-header-title">
                        <i class="fas fa-robot" style="color: #38bdf8; font-size: 1.1rem;"></i>
                        <div>
                            <h3 id="michatbot-header-name" style="margin:0; font-size: 0.95rem; font-weight: 600; color: #f8fafc; letter-spacing: 0.5px;">VikingTCG</h3>
                            <div style="font-size: 0.72rem; color: #38bdf8; display: flex; align-items: center; gap: 6px;">
                                <span id="michatbot-header-sub">En línea</span> <span class="chat-status-indicator"></span>
                            </div>
                        </div>
                    </div>
                    <div class="chat-header-controls">
                        <div class="chat-voice-toggle-btn" id="michatbot-chat-voice-toggle" title="Respuesta por voz"><i class="fas fa-volume-up"></i></div>
                        <div class="chat-close-btn" id="close-michatbot-chat">&times;</div>
                    </div>
                </div>

                <!-- 3D GLTF Stage inside Chat -->
                <div id="chat-gltf-stage">
                    <div id="chat-gltf-bubble">¡Hola!</div>
                    <div id="chat-gltf-viewer-wrapper" style="width: 100%; height: 100%;"></div>
                </div>

                <div class="chat-messages" id="michatbot-chat-messages"></div>

                <div id="michatbot-image-preview-container">
                    <img id="michatbot-image-preview" src="" alt="Vista previa">
                    <span style="font-size: 0.78rem; color: #cbd5e1; flex: 1;">Imagen adjunta lista para enviar</span>
                    <i class="fas fa-times" id="michatbot-remove-image-btn" title="Quitar imagen"></i>
                </div>

                <div class="chat-footer">
                    <div class="chat-input-wrapper">
                        <input type="file" id="michatbot-file-input" accept="image/*" style="display: none;">
                        <div class="chat-action-btn" id="michatbot-btn-attach" title="Adjuntar imagen"><i class="fas fa-image"></i></div>
                        <div class="chat-action-btn" id="michatbot-btn-mic" title="Dictar por voz"><i class="fas fa-microphone"></i></div>
                        <textarea id="michatbot-chat-input" placeholder="Escribe tu mensaje..." rows="1" autocomplete="off"></textarea>
                        <div class="chat-send-btn" id="michatbot-chat-send"><i class="fas fa-paper-plane"></i></div>
                    </div>
                </div>
            </div>
        `);
        window.botInstance.updateVoiceUI();
    }

    if (!$('#michatbot-detail-overlay').length) {
        $('body').append(`
            <div id="michatbot-detail-overlay">
                <span id="close-michatbot-detail">&times;</span>
                <div id="michatbot-detail-viewer-container"></div>
                <h2 id="michatbot-detail-name">Nombre</h2>
            </div>
        `);
    }

    setupImageUploadAndVoiceHandlers();

    // El modelo puede venir de la caché de otra cuenta u otra tienda. Si el
    // dueño no coincide, se descarta y se espera a la lectura real.
    if (window.__currentSpiritFromCache) {
        if (window.currentSpirit && window.currentSpirit === window.__cachedSpiritRef) {
            const scoped = getCachedSpirit();
            if (scoped && scoped.gltf_url) {
                window.currentSpirit = scoped;
                window.__cachedSpiritRef = scoped;
            } else {
                discardStaleCachedSpirit();
            }
        } else {
            // Otra vista ya cargó el asistente real desde la BD.
            window.__currentSpiritFromCache = false;
        }
    }

    // En páginas públicas el id de la tienda llega después del primer pintado.
    // Se re-comprueba el dueño de la caché un poco más tarde para no dejar el
    // modelo de otra tienda si `loadStoreData` falla o tarda.
    if (window.__currentSpiritFromCache && !window.__staleOwnerRecheck) {
        window.__staleOwnerRecheck = setTimeout(() => {
            window.__staleOwnerRecheck = null;
            if (discardStaleCachedSpirit()) revalidateSpiritFromDb({ force: true });
        }, 3000);
    }

    if (forceRefresh || !window.currentSpirit) {
        // First check fast local cache to avoid visual delay & flickering
        if (!window.currentSpirit) {
            const cached = getCachedSpirit();
            if (cached && cached.gltf_url) {
                window.currentSpirit = cached;
                window.__cachedSpiritRef = cached;
                window.__currentSpiritFromCache = true;
            }
        }

        const fresh = await lookupSpiritFromDb();
        if (fresh) {
            window.currentSpirit = fresh;
            window.__currentSpiritFromCache = false;
            window.__cachedSpiritRef = null;
            setCachedSpirit(fresh);
            lastSpiritRevalidateAt = Date.now();
        }
        if (!window.currentSpirit) {
            if (spiritLookupRetries < 5) {
                spiritLookupRetries++;
                setTimeout(() => initMichatbot(), 2000 * spiritLookupRetries);
            }
            return;
        }
        spiritLookupRetries = 0;
    } else {
        setCachedSpirit(window.currentSpirit);
    }

    const gltfUrl = window.currentSpirit.gltf_url;
    const $modelContainer = $('#michatbot-model-container');
    if (useMobile3D()) {
        // Mobile: single lightweight Three.js viewer reused everywhere. If it
        // cannot start, fall back to model-viewer so the assistant still shows.
        if (!$modelContainer.find('.michatbot-mobile-viewer').length) $modelContainer.empty();
        window.MichatbotMobile3D.create($modelContainer[0], { autoRotate: true })
            .then((v) => {
                // Read the URL at resolve time: the viewer starts asynchronously
                // and a revalidation may have replaced the model meanwhile.
                const resolvedUrl = (window.currentSpirit && window.currentSpirit.gltf_url) || gltfUrl;
                if (v) v.setModel(resolvedUrl);
                else buildCornerModelViewer(resolvedUrl, forceRefresh);
            });
    } else {
        buildCornerModelViewer(gltfUrl, forceRefresh);
    }

    // El localStorage del visitante puede tener una URL vieja o el asistente de
    // una sesión anterior. Se revalida en segundo plano (y se reintenta si la
    // lectura falla) para que el visor cambie sin recargar la página.
    revalidateSpiritFromDb({});

    // The tap-to-open-menu gesture lives on the model container so it works for
    // both model-viewer (desktop) and the Three.js canvas (mobile).
    if ($modelContainer.length && !$modelContainer[0]._hasTapHandler) {
        $modelContainer[0]._hasTapHandler = true;
        let touchStartTime = 0, startX_click, startY_click, isInteractingWithModel = false;
        $modelContainer[0].addEventListener('pointerdown', (e) => { touchStartTime = Date.now(); startX_click = e.clientX; startY_click = e.clientY; isInteractingWithModel = false; });
        $modelContainer[0].addEventListener('pointermove', (e) => { if (startX_click === undefined) return; const dist = Math.sqrt(Math.pow(e.clientX - startX_click, 2) + Math.pow(e.clientY - startY_click, 2)); if (dist > 10) isInteractingWithModel = true; });
        $modelContainer[0].addEventListener('click', (e) => { const touchDuration = Date.now() - touchStartTime; if (touchDuration < 300 && !isInteractingWithModel) { e.stopPropagation(); $('#michatbot-menu').fadeToggle(250); } });
    }

    const viewer = document.getElementById('michatbot-viewer');
    let touchStartTime = 0, startX_click, startY_click, isInteractingWithModel = false;
    if (viewer) {
        viewer.addEventListener('pointerdown', (e) => { touchStartTime = Date.now(); startX_click = e.clientX; startY_click = e.clientY; isInteractingWithModel = false; });
        viewer.addEventListener('pointermove', (e) => { if (startX_click === undefined) return; const dist = Math.sqrt(Math.pow(e.clientX - startX_click, 2) + Math.pow(e.clientY - startY_click, 2)); if (dist > 10) isInteractingWithModel = true; });
        viewer.addEventListener('click', (e) => { const touchDuration = Date.now() - touchStartTime; if (touchDuration < 300 && !isInteractingWithModel) { e.stopPropagation(); $('#michatbot-menu').fadeToggle(250); } });

        // WebGL context-loss handling.
        //
        // model-viewer already restores a lost context on its own, so we must NOT
        // reload the src in response: doing that started a loop (reload -> error
        // -> rebuild) that leaked one WebGL context per cycle until the browser
        // stopped handing out new ones, which is exactly the white-box + empty
        // viewer symptom. Instead we only intervene on a genuine load error and
        // release the old context before any rebuild.
        if (!viewer._hasWebglRecoveryListeners) {
            viewer._hasWebglRecoveryListeners = true;

            // Explicitly drop the GPU context of a viewer we are about to discard.
            // Detaching the element is not enough: the context stays alive until
            // the browser decides to reclaim it, and phones cap how many exist.
            const releaseViewerContext = releaseModelViewerContext;

            let lastRecovery = 0;
            const recoverModelViewer = (reason) => {
                const now = Date.now();
                // Back off so a burst of error events cannot trigger a rebuild storm.
                if (now - lastRecovery < 8000) return;
                lastRecovery = now;

                const container = document.getElementById('michatbot-model-container');
                const current = document.getElementById('michatbot-viewer');
                if (!container || !current) return;

                // Never rebuild while the viewer is on loan to the chat/detail
                // overlay: just re-assign the src so it reloads in place.
                const src = window.currentSpirit?.gltf_url;
                if (!container.contains(current)) {
                    if (src && current.getAttribute('src') !== src) current.setAttribute('src', src);
                    return;
                }

                console.warn(`[Michatbot 3D] Reconstruyendo visor 3D (${reason}).`);
                releaseViewerContext(current);
                try { current.removeAttribute('src'); } catch (e) {}
                container.innerHTML = '';
                setTimeout(() => initMichatbot(true), 120);
            };

            viewer.addEventListener('error', () => {
                // model-viewer emits `error` on transient failures too; only the
                // watchdog below decides whether a rebuild is actually needed.
                console.warn('[Michatbot 3D] Error transitorio en model-viewer.');
                setTimeout(() => {
                    const v = document.getElementById('michatbot-viewer');
                    if (v && v.loaded === false && !v._recovering) {
                        v._recovering = true;
                        recoverModelViewer('error event');
                        setTimeout(() => { v._recovering = false; }, 10000);
                    }
                }, 4000);
            });

            // A restored context means the GPU recovered on its own; only nudge
            // the viewer to repaint, never reload the model.
            const attachCanvasListeners = () => {
                const canvas = viewer.shadowRoot ? viewer.shadowRoot.querySelector('canvas') : viewer.querySelector('canvas');
                if (canvas && !canvas._hasContextLostHandler) {
                    canvas._hasContextLostHandler = true;
                    canvas.addEventListener('webglcontextlost', (e) => {
                        e.preventDefault();
                        console.warn('[Michatbot 3D] webglcontextlost interceptado en canvas.');
                    }, false);
                    canvas.addEventListener('webglcontextrestored', () => {
                        console.log('[Michatbot 3D] webglcontextrestored: repintando sin recargar.');
                    }, false);
                }
            };

            viewer.addEventListener('load', () => {
                attachCanvasListeners();
            });
            attachCanvasListeners();
        }
    }

    $(document).off('click.michatbot').on('click.michatbot', function(e) { if (!$(e.target).closest('#companion-wrapper').length) { $('#michatbot-menu').fadeOut(250); } });

    $('#michatbot-opt-chat').off('click').on('click', function(e) {
        e.stopPropagation();
        openMichatbotChat();
    });

    $('#michatbot-opt-voice').off('click').on('click', function(e) { e.stopPropagation(); window.botInstance.toggleVoice(); });
    $('#michatbot-chat-voice-toggle').off('click').on('click', function(e) { e.stopPropagation(); window.botInstance.toggleVoice(); });
    $('#michatbot-opt-mute').off('click').on('click', function(e) { e.stopPropagation(); window.botInstance.toggleMute(); });
    $('#michatbot-opt-play').off('click').on('click', function(e) { e.stopPropagation(); window.location.href = 'play.html'; });

    // Add "Mira Esto" Hands-free Camera Command listener in companion menu
    if (!$('#michatbot-opt-look-this').length) {
        $('#michatbot-opt-chat').after(`
            <div class="michatbot-menu-item" id="michatbot-opt-look-this" title="Decir 'Mira esto' para escanear con la cámara"><i class="fas fa-eye"></i> Escuchar "Mira esto"</div>
        `);
    }

    $('#michatbot-opt-look-this').off('click').on('click', function(e) {
        e.stopPropagation();
        $('#michatbot-menu').fadeOut(250);
        window.toggleHandsFreeLookCommand();
    });

    // Handle "Jugar" button click with device auto-detection
    $('#michatbot-opt-play-duel').off('click').on('click', function(e) {
        e.stopPropagation();
        $('#michatbot-menu').fadeOut(250);
        const isMobile = window.innerWidth <= 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        if (isMobile) {
            window.location.href = 'configDuelMobile.html';
        } else {
            window.location.href = 'configDuel.html';
        }
    });

    $('#michatbot-opt-detail').off('click').on('click', function(e) {
        e.stopPropagation();
        // Pause main companion rotation while detail overlay is shown
        const mainV = document.getElementById('michatbot-viewer');
        if (mainV) {
            mainV.removeAttribute('auto-rotate');
        }
        if (useMobileViewer() && window.MichatbotMobile3D.moveTo($('#michatbot-detail-viewer-container')[0])) {
            window.MichatbotMobile3D.resume();
            window.MichatbotMobile3D.setAutoRotate(true);
        } else if (isLowPowerDevice() && movePrimaryViewerTo('#michatbot-detail-viewer-container')) {
            const mv = document.getElementById('michatbot-viewer');
            if (mv && !mv.hasAttribute('auto-rotate')) mv.setAttribute('auto-rotate', '');
        } else {
            $('#michatbot-detail-viewer-container').html(`
                <model-viewer
                    src="${window.currentSpirit.gltf_url}"
                    camera-controls
                    auto-rotate
                    ${primaryViewerQualityAttrs()}
                    interaction-prompt="none"
                    camera-orbit="auto 75deg auto"
                    field-of-view="auto"
                    min-field-of-view="5deg"
                    max-field-of-view="45deg"
                    disable-zoom
                    disable-pan
                    bounds="tight"
                    auto-rotate-delay="0"
                    rotation-speed="0.5"
                    loading="eager"
                    style="width: 100%; height: 100%; background-color: transparent !important;"
                    oncontextmenu="return false;">
                </model-viewer>
            `);
        }
        $('#michatbot-detail-name').text(window.currentSpirit.name);
        $('#michatbot-detail-overlay').css('display', 'flex').hide().fadeIn(400);
        $('#michatbot-menu').fadeOut(250);
    });

    // Restore the last chosen assistant size so it does not jump back to 150px
    // (and reallocate the WebGL buffer) on every page load.
    try {
        const savedScale = parseFloat(localStorage.getItem('michatbot_scale'));
        if (savedScale && savedScale >= 0.5 && savedScale <= 2.5) {
            $('#michatbot-scale-slider').val(savedScale);
            window.botInstance.setScale(savedScale, false);
        }
    } catch (e) {}

    $('#michatbot-scale-slider').off('input').on('input', function() { window.botInstance.setScale($(this).val()); });

    $('#michatbot-chat-send').off('click').on('click', function() { handleSendAIChatMessage(); });
    $('#michatbot-chat-input').off('keydown input').on('keydown', function(e) {
        if (e.key === 'Enter' || e.keyCode === 13) {
            if (!e.shiftKey) {
                e.preventDefault();
                handleSendAIChatMessage();
            }
        }
    }).on('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    });
    $('#close-michatbot-chat').off('click').on('click', closeMichatbotChat);
    $('#close-michatbot-detail').off('click touchend').on('click touchend', function(e) {
        e.preventDefault();
        e.stopPropagation();
        $('#michatbot-detail-overlay').fadeOut(300, function() {
            const $detailContainer = $('#michatbot-detail-viewer-container');
            // On phones the single viewer was moved here; send it back instead of
            // destroying its WebGL context (mobile Three.js or model-viewer).
            if (useMobile3D()) {
                window.MichatbotMobile3D.moveTo($('#michatbot-model-container')[0]);
            } else if ($detailContainer.find('#michatbot-viewer').length) {
                returnPrimaryViewerHome();
            } else {
                // Free WebGL context immediately when detail modal is closed
                const detViewer = $detailContainer.find('model-viewer')[0];
                if (detViewer) {
                    try {
                        detViewer.removeAttribute('src');
                    } catch (e) {}
                }
                $detailContainer.empty();
            }
            // Resume main companion auto-rotate if it was paused
            const mainV = document.getElementById('michatbot-viewer');
            if (mainV && !mainV.hasAttribute('auto-rotate')) {
                mainV.setAttribute('auto-rotate', '');
            }
        });
    });

    setTimeout(checkAuctionStatusOnLoad, 3000);
    setupContinuousVoiceCommandListener();
}

/**
 * Hands-Free Camera & Vision Command System ("Mira esto")
 * Listens for speech phrases like "mira esto", "mira esto gemini", "qué ves", "escanea esto",
 * automatically triggers camera frame capture, sends snapshot to Gemini Vision Edge Function,
 * and speaks the response aloud using TTS.
 */
window.isHandsFreeListening = localStorage.getItem('michatbot_handsfree') === 'true';
window.handsFreeRecognizer = null;
window.isProcessingHandsFreeVision = false;

window.toggleHandsFreeLookCommand = function() {
    window.isHandsFreeListening = !window.isHandsFreeListening;
    localStorage.setItem('michatbot_handsfree', window.isHandsFreeListening);
    if (window.isHandsFreeListening) {
        window.botInstance.say("Escuchando comando 'Mira esto'...");
        startContinuousVoiceCommandListener();
    } else {
        stopContinuousVoiceCommandListener();
        window.botInstance.say("Comando 'Mira esto' desactivado.");
    }
};

function setupContinuousVoiceCommandListener() {
    if (window.isHandsFreeListening) {
        startContinuousVoiceCommandListener();
    }
}

function startContinuousVoiceCommandListener() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (window.handsFreeRecognizer) {
        try { window.handsFreeRecognizer.stop(); } catch (e) {}
    }

    const rec = new SpeechRecognition();
    rec.lang = 'es-ES';
    rec.continuous = true;
    rec.interimResults = false;

    rec.onresult = function(event) {
        if (window.isProcessingHandsFreeVision) return;

        const lastResultIndex = event.results.length - 1;
        const transcript = (event.results[lastResultIndex][0].transcript || "").toLowerCase().trim();
        console.log("Comando de voz detectado:", transcript);

        const triggers = ["mira esto", "mira esto gemini", "mira gemini", "que ves", "qué ves", "escanea esto", "mira esta carta", "qué carta es esta", "que carta es esta"];
        const matched = triggers.some(trig => transcript.includes(trig));

        if (matched) {
            window.botInstance.say("Viendo...");
            captureAndProcessHandsFreeVision();
        }
    };

    rec.onerror = function(err) {
        if (window.isHandsFreeListening && err.error !== 'aborted') {
            setTimeout(() => {
                if (window.isHandsFreeListening) startContinuousVoiceCommandListener();
            }, 3000);
        }
    };

    rec.onend = function() {
        if (window.isHandsFreeListening) {
            setTimeout(() => {
                if (window.isHandsFreeListening) startContinuousVoiceCommandListener();
            }, 1000);
        }
    };

    window.handsFreeRecognizer = rec;
    try {
        rec.start();
    } catch (e) {}
}

function stopContinuousVoiceCommandListener() {
    if (window.handsFreeRecognizer) {
        try { window.handsFreeRecognizer.stop(); } catch (e) {}
        window.handsFreeRecognizer = null;
    }
}

async function captureAndProcessHandsFreeVision() {
    if (window.isProcessingHandsFreeVision) return;
    window.isProcessingHandsFreeVision = true;

    let mediaStream = null;
    try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
        });

        const video = document.createElement('video');
        video.srcObject = mediaStream;
        video.setAttribute('playsinline', 'true');
        video.muted = true;
        await video.play();

        // Wait brief moment for camera feed stabilization
        await new Promise(resolve => setTimeout(resolve, 800));

        const canvas = document.createElement('canvas');
        const targetWidth = 640;
        const targetHeight = Math.round((video.videoHeight || 720) * (640 / (video.videoWidth || 1280)));
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, targetWidth, targetHeight);

        const base64Data = canvas.toDataURL('image/jpeg', 0.65);

        // Stop camera tracks immediately after frame capture
        mediaStream.getTracks().forEach(track => track.stop());

        if (typeof _supabase === 'undefined') {
            window.botInstance.say("Error de conexión a la base de datos.");
            window.isProcessingHandsFreeVision = false;
            return;
        }

        const isAdmin = checkIsAdminSession();
        const targetStoreId = getActiveStoreId();

        const { data, error } = await _supabase.functions.invoke('spirit-chat', {
            body: {
                message: "Analiza la imagen capturada. Si es una carta de TCG, dime su nombre exacto y detalles. Si es un objeto, describe brevemente qué estás viendo.",
                image_base64: base64Data,
                image_mime: 'image/jpeg',
                is_admin: isAdmin,
                store_id: targetStoreId
            }
        });

        if (error) {
            window.botInstance.say("No pude procesar la imagen en este momento.");
        } else if (data && data.reply) {
            const cleanReply = removeEmojis(data.reply);
            window.botInstance.say(cleanReply, 10000);

            // Add to chat history
            addUserMessage("Mira esto [Captura de cámara]", base64Data);
            addBotMessage(formatMarkdownResponse(cleanReply));
        } else {
            window.botInstance.say("No pude determinar qué estoy viendo.");
        }
    } catch (e) {
        console.error("Error en captura hands-free:", e);
        if (mediaStream) {
            mediaStream.getTracks().forEach(track => track.stop());
        }
        window.botInstance.say("No pude acceder a la cámara para tomar la foto.");
    } finally {
        window.isProcessingHandsFreeVision = false;
    }
}

function setupImageUploadAndVoiceHandlers() {
    $('#michatbot-btn-attach').off('click').on('click', function() {
        $('#michatbot-file-input').click();
    });

    $('#michatbot-file-input').off('change').on('change', function(e) {
        const file = e.target.files && e.target.files[0];
        if (file) handleSelectedImageFile(file);
    });

    $('#michatbot-remove-image-btn').off('click').on('click', function() {
        window.selectedChatImageBase64 = null;
        $('#michatbot-file-input').val('');
        $('#michatbot-image-preview-container').hide();
    });

    const $chatContainer = $('#michatbot-chat-container');
    let dragCounter = 0;

    $chatContainer.off('dragenter').on('dragenter', function(e) {
        e.preventDefault();
        e.stopPropagation();
        dragCounter++;
        $('#michatbot-drop-overlay').css('display', 'flex');
    });

    $chatContainer.off('dragover').on('dragover', function(e) {
        e.preventDefault();
        e.stopPropagation();
    });

    $chatContainer.off('dragleave dragend').on('dragleave dragend', function(e) {
        e.preventDefault();
        e.stopPropagation();
        dragCounter--;
        if (dragCounter <= 0) {
            dragCounter = 0;
            $('#michatbot-drop-overlay').hide();
        }
    });

    $chatContainer.off('drop').on('drop', function(e) {
        e.preventDefault();
        e.stopPropagation();
        dragCounter = 0;
        $('#michatbot-drop-overlay').hide();
        const files = e.originalEvent?.dataTransfer?.files;
        if (files && files.length > 0 && files[0].type.startsWith('image/')) {
            handleSelectedImageFile(files[0]);
        }
    });

    // Voice recognition setup
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
        $('#michatbot-btn-mic').off('click').on('click', function() {
            const $micBtn = $(this);
            if ($micBtn.hasClass('recording')) {
                if (window.speechRecognitionInstance) window.speechRecognitionInstance.stop();
                return;
            }

            const rec = new SpeechRecognition();
            rec.lang = 'es-ES';
            rec.interimResults = false;
            rec.maxAlternatives = 1;

            rec.onstart = function() {
                $micBtn.addClass('recording');
                $('#michatbot-chat-input').attr('placeholder', 'Escuchando...');
            };

            rec.onresult = function(event) {
                const transcript = event.results[0][0].transcript;
                if (transcript) {
                    $('#michatbot-chat-input').val(transcript);
                }
            };

            rec.onerror = function() {
                $micBtn.removeClass('recording');
                $('#michatbot-chat-input').attr('placeholder', 'Escribe tu mensaje...');
            };

            rec.onend = function() {
                $micBtn.removeClass('recording');
                $('#michatbot-chat-input').attr('placeholder', 'Escribe tu mensaje...');
            };

            window.speechRecognitionInstance = rec;
            rec.start();
        });
    } else {
        $('#michatbot-btn-mic').hide();
    }
}

function handleSelectedImageFile(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        window.selectedChatImageBase64 = e.target.result;
        $('#michatbot-image-preview').attr('src', window.selectedChatImageBase64);
        $('#michatbot-image-preview-container').css('display', 'flex');
    };
    reader.readAsDataURL(file);
}

function checkIsAdminSession() {
    const isPublicSpace = window.location.pathname.includes('public.html') || (window.location.search && window.location.search.includes('store='));
    if (isPublicSpace) return false;

    let user = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : null;
    if (!user) {
        const stored = localStorage.getItem('tcg_session');
        if (stored) {
            try { user = JSON.parse(stored); } catch (e) {}
        }
    }
    return !!user;
}

function getActiveStoreId() {
    const isPublicSpace = window.location.pathname.includes('public.html') || !!window.currentStoreId;
    if (isPublicSpace && window.currentStoreId) return window.currentStoreId;

    let user = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : null;
    if (!user) {
        const stored = localStorage.getItem('tcg_session');
        if (stored) {
            try { user = JSON.parse(stored); } catch (e) {}
        }
    }
    return user ? user.id : null;
}

// El contexto de la tienda se consulta solo cuando el mensaje tiene que ver con
// el negocio. Así una pregunta general (clima, matemáticas, charla) no toca la
// base de datos. Se cachea unos minutos para no repetir las mismas consultas.
const STORE_CONTEXT_TTL_MS = 2 * 60 * 1000;
let storeContextCache = null; // { key, text, ts, names }

const BUSINESS_CONTEXT_KEYWORDS = [
    'carta', 'cartas', 'carpeta', 'carpetas', 'album', 'albumes', 'binder', 'binders',
    'inversion', 'inversiones', 'coleccion', 'colecciones', 'inventario',
    'precio', 'precios', 'cuesta', 'cuestan', 'stock', 'disponible', 'disponibilidad',
    'agotado', 'agotada', 'vender', 'venta', 'ventas', 'vendido', 'vendidos',
    'compra', 'comprar', 'pedido', 'pedidos', 'apartado', 'apartar', 'reserva', 'reservas',
    'envio', 'envios', 'guia', 'guias', 'rastreo', 'tracking', 'paqueteria',
    'horario', 'horarios', 'ubicacion', 'direccion', 'contacto', 'whatsapp', 'messenger',
    'entrega', 'entregas', 'pago', 'pagos', 'subasta', 'subastas',
    'evento', 'eventos', 'torneo', 'torneos',
    'cliente', 'clientes', 'proveedor', 'proveedores', 'preventa', 'preventas',
    'sellado', 'sellados', 'sobre', 'sobres', 'booster', 'etb', 'tcg',
    'pokemon', 'yugioh', 'magic', 'one piece', 'digimon', 'dragon ball',
    'mazo', 'mazos', 'deck', 'decks', 'tengo', 'tienes', 'tiene',
    'wishlist', 'buscada', 'buscadas', 'busco',
    'accesorio', 'accesorios',
    'producto', 'productos', 'tienda', 'negocio', 'perfil',
    'ganancia', 'ganancias', 'costo', 'costos', 'invertido', 'reporte',
    'estadistica', 'estadisticas'
];

function normalizeForContextMatch(value) {
    return String(value || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9ñ\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function extractContextNames(text) {
    const names = new Set();
    const re = /"([^"\n]{3,80})"/g;
    let match;
    while ((match = re.exec(text)) !== null) {
        const name = normalizeForContextMatch(match[1]);
        if (name.length >= 4) names.add(name);
    }
    return names;
}

function shouldAttachStoreContext(text) {
    const normalized = normalizeForContextMatch(text);
    if (!normalized) return false;

    if (BUSINESS_CONTEXT_KEYWORDS.some(keyword => normalized.includes(keyword))) return true;

    const generalOnly = /^(hola|holi|buenas|hey|hi|hello|que tal|que onda|gracias|muchas gracias|quien eres|como estas|que puedes hacer|ayuda|adios|hasta luego)\b/.test(normalized);
    if (generalOnly && normalized.split(' ').length <= 6) return false;

    if (storeContextCache && storeContextCache.names) {
        for (const name of storeContextCache.names) {
            if (normalized.includes(name)) return true;
        }
    }
    return false;
}

function storeContextCacheKey(targetStoreId, isAdmin) {
    return `${targetStoreId}:${isAdmin ? 'admin' : 'public'}`;
}

function invalidateStoreContext() {
    storeContextCache = null;
}
window.invalidateStoreContext = invalidateStoreContext;

async function handleSendAIChatMessage() {
    const $input = $('#michatbot-chat-input');
    const text = $input.val().trim();
    const imageBase64 = window.selectedChatImageBase64;

    if (!text && !imageBase64) return;

    addUserMessage(text, imageBase64);

    $input.val('');
    $input.css('height', 'auto');
    window.selectedChatImageBase64 = null;
    $('#michatbot-file-input').val('');
    $('#michatbot-image-preview-container').hide();

    const $c = $('#michatbot-chat-messages');
    const $loadingMsg = $('<div class="msg-bot-loading" id="michatbot-loading"><i class="fas fa-circle-notch fa-spin"></i> Procesando...</div>');
    $c.append($loadingMsg);
    $c.scrollTop($c[0].scrollHeight);

    // checkIsAdminSession() ya devuelve false en public.html y en enlaces ?store=.
    const isAdmin = checkIsAdminSession();
    const targetStoreId = getActiveStoreId();

    try {
        if (typeof _supabase === 'undefined') {
            throw new Error("Conexión con la base de datos no disponible.");
        }

        let dbContext = '';
        if (shouldAttachStoreContext(text) && targetStoreId && typeof _supabase !== 'undefined') {
            const cacheKey = storeContextCacheKey(targetStoreId, isAdmin);
            const cachedContext = storeContextCache;
            if (cachedContext && cachedContext.key === cacheKey && (Date.now() - cachedContext.ts) < STORE_CONTEXT_TTL_MS) {
                dbContext = cachedContext.text;
            } else {
                try {
                // 0. Fetch user profile data (perfil.html) including additional info blocks
                const { data: userProfile } = await _supabase
                    .from('usuarios')
                    .select('*')
                    .eq('id', targetStoreId)
                    .maybeSingle();

                if (userProfile) {
                    dbContext += '--- INFORMACIÓN DEL PERFIL DE LA TIENDA / USUARIO (PERFIL.HTML) ---\n';
                    dbContext += `- ID Usuario: ${userProfile.id}\n`;
                    if (userProfile.username) dbContext += `- Nombre de Usuario: ${userProfile.username}\n`;
                    if (userProfile.store_name) dbContext += `- Nombre de la Tienda: ${userProfile.store_name}\n`;
                    if (userProfile.horario) dbContext += `- Horario de Atención: ${userProfile.horario}\n`;
                    if (userProfile.ubicacion) dbContext += `- Ubicación / Dirección: ${userProfile.ubicacion}\n`;
                    if (userProfile.whatsapp_link) dbContext += `- WhatsApp: ${userProfile.whatsapp_link}\n`;
                    if (userProfile.messenger_link) dbContext += `- Messenger: ${userProfile.messenger_link}\n`;
                    if (userProfile.custom_domain) dbContext += `- Dominio Web: ${userProfile.custom_domain}\n`;
                    if (userProfile.email && isAdmin) dbContext += `- Correo Electrónico: ${userProfile.email}\n`;

                    let addInfo = userProfile.additional_info;
                    if (typeof addInfo === 'string') {
                        try { addInfo = JSON.parse(addInfo); } catch (e) { addInfo = []; }
                    }
                    if (Array.isArray(addInfo) && addInfo.length > 0) {
                        dbContext += '  [Información Adicional del Negocio / Asistente]:\n';
                        addInfo.forEach((item, idx) => {
                            if (item.title || item.description) {
                                dbContext += `   * Bloque ${idx + 1}: "${item.title || 'Información'}" -> ${item.description || ''}\n`;
                            }
                        });
                    }
                    dbContext += '\n';
                }

                // 1. Fetch preorders
                const { data: preorders } = await _supabase
                    .from('preorders')
                    .select('*')
                    .eq('user_id', targetStoreId);

                if (preorders && preorders.length > 0) {
                    dbContext += '--- TABLA COMPLETA DE PREVENTAS EN LA TIENDA ---\n';
                    preorders.forEach(p => {
                        let clients = p.clients_list;
                        if (typeof clients === 'string') {
                            try { clients = JSON.parse(clients); } catch (e) { clients = []; }
                        }
                        if (!Array.isArray(clients)) clients = [];

                        let reserved = clients.reduce((sum, c) => sum + (parseInt(c.qty) || 0), 0);
                        let maxStock = parseInt(p.max_stock) || 0;
                        let available = Math.max(0, maxStock - reserved);

                        if (isAdmin) {
                            dbContext += `- [ID: ${p.id}] "${p.name}" | TCG: ${p.tcg || 'Otro'} | Precio Venta: ${p.price || 'N/A'} | Aparta Desde: ${p.reserve_amount || 'N/A'} | Costo Compra/Inversión: $${p.cost_price || 0} | Límite x Pers.: ${p.per_person_limit || 'Sin límite'} | Stock Total: ${maxStock} | Reservados: ${reserved} | Disponibles: ${available} | Fecha Inicio: ${p.start_date || 'N/A'} | Fecha Límite Pago: ${p.payment_deadline || p.deadline || 'N/A'} | Fecha Llegada: ${p.arrival_date || 'N/A'} | Visibilidad: ${p.is_public !== false ? 'Público' : 'Privado'}\n`;
                            if (clients.length > 0) {
                                dbContext += `  [Lista de Clientes en Preventa]:\n`;
                                clients.forEach(c => {
                                    dbContext += `   * Cliente: "${c.name}" | Cantidad: ${c.qty} | Anticipo/Depósito: $${parseFloat(c.deposit||0).toFixed(2)} | Estado Pago: ${c.status_payment || c.status || 'Pendiente'} | Estado Entrega: ${c.status_delivery || 'Por Entregar'}\n`;
                                });
                            }
                        } else if (p.is_public !== false) {
                            dbContext += `- "${p.name}" | TCG: ${p.tcg || 'Otro'} | Precio Venta: ${p.price || 'N/A'} | Aparta Desde: ${p.reserve_amount || 'N/A'} | Disponibles: ${available} | Límite Pago: ${p.payment_deadline || p.deadline || 'N/A'} | Llegada Est.: ${p.arrival_date || 'N/A'}\n`;
                        }
                    });
                }

                // 2. Fetch sealed products
                const { data: sealedProds } = await _supabase
                    .from('sealed_products')
                    .select('*')
                    .eq('user_id', targetStoreId);

                if (sealedProds && sealedProds.length > 0) {
                    dbContext += '\n--- CATÁLOGO DE PRODUCTOS SELLADOS ---\n';
                    sealedProds.forEach(sp => {
                        const stockVal = sp.stock !== undefined ? sp.stock : (sp.quantity !== undefined ? sp.quantity : 1);
                        if (isAdmin) {
                            dbContext += `- [ID: ${sp.id}] "${sp.name}" | TCG: ${sp.tcg || 'Otro'} | Precio Venta: ${sp.price || 'N/A'} | Descuento: ${sp.discount || 'Sin desc.'} | Costo Compra: $${sp.cost_price || sp.cost || 0} | Ganancia Est.: ${sp.estimated_profit || sp.profit || 0} | Stock: ${stockVal} | Estado: ${sp.status || 'Disponible'} | Visibilidad: ${sp.is_public !== false ? 'Público' : 'Privado'}\n`;
                        } else if (sp.is_public !== false) {
                            dbContext += `- "${sp.name}" | TCG: ${sp.tcg || 'Otro'} | Precio: ${sp.price || 'N/A'} | Estado: ${sp.status || 'Disponible'} | Stock: ${stockVal}\n`;
                        }
                    });
                }

                // 3. Fetch Binders & Cards Inventory
                const { data: userBinders } = await _supabase
                    .from('binders')
                    .select('id, title, is_public')
                    .eq('user_id', targetStoreId);

                if (userBinders && userBinders.length > 0) {
                    const visibleBinders = isAdmin ? userBinders : userBinders.filter(b => b.is_public !== false);
                    const binderIds = visibleBinders.map(b => b.id);
                    const { data: userPages } = await _supabase
                        .from('binder_pages')
                        .select('id, binder_id')
                        .in('binder_id', binderIds);

                    if (userPages && userPages.length > 0) {
                        const pageMap = {};
                        userPages.forEach(p => {
                            const foundB = visibleBinders.find(b => b.id === p.binder_id);
                            if (foundB) pageMap[p.id] = foundB.title;
                        });

                        const { data: userSlots } = await _supabase
                            .from('binder_card_slots')
                            .select('*')
                            .in('page_id', Object.keys(pageMap))
                            .not('image_url', 'is', null);

                        if (userSlots && userSlots.length > 0) {
                            dbContext += '\n--- INVENTARIO Y STOCK DE CARTAS EN BINDERS ---\n';
                            userSlots.forEach(slot => {
                                if (!pageMap[slot.page_id]) return;
                                const bTitle = pageMap[slot.page_id];
                                const qty = slot.quantity !== undefined && slot.quantity !== null && slot.quantity !== '' ? parseInt(slot.quantity) : 1;
                                const statusStr = qty <= 0 ? 'AGOTADO' : `Disponible (${qty} copias)`;
                                if (isAdmin) {
                                    dbContext += `- [ID: ${slot.id}] "${slot.name || 'Carta'}" | Álbum/Binder: "${bTitle}" | Rareza: ${slot.rarity || '-'} | Expansión: ${slot.expansion || '-'} | Condición: ${slot.condition || 'M'} | Costo Inversión: $${slot.cost_price || 0} | Precio Venta: $${slot.price || 0} | Stock: ${qty} | Estado: ${statusStr}\n`;
                                } else if (qty > 0) {
                                    dbContext += `- "${slot.name || 'Carta'}" | Binder: "${bTitle}" | Rareza: ${slot.rarity || '-'} | Precio: $${slot.price || 0} | Stock: ${qty}\n`;
                                }
                            });
                        }
                    }
                }

                // 4. Fetch sales & notifications (Sealed & Binders)
                if (isAdmin) {
                    const { data: sales } = await _supabase
                        .from('sealed_product_sales')
                        .select('*')
                        .eq('seller_id', targetStoreId)
                        .order('created_at', { ascending: false })
                        .limit(20);

                    const { data: binderSalesData } = await _supabase
                        .from('binder_sales')
                        .select('*')
                        .eq('seller_id', targetStoreId)
                        .order('created_at', { ascending: false })
                        .limit(25);

                    if ((sales && sales.length > 0) || (binderSalesData && binderSalesData.length > 0)) {
                        dbContext += '\n--- HISTORIAL DE VENTAS Y REPORTES DE CLIENTES (PRODUCTOS Y BINDERS) ---\n';
                        if (binderSalesData) {
                            binderSalesData.forEach(bs => {
                                let itemsStr = '';
                                if (Array.isArray(bs.items)) {
                                    itemsStr = bs.items.map(i => `${i.cart_quantity || 1}x ${i.name || 'Carta'}`).join(', ');
                                } else {
                                    itemsStr = 'Cartas de Binder';
                                }
                                const dateStr = bs.created_at ? new Date(bs.created_at).toLocaleDateString() : '';
                                dbContext += `- [VENTA BINDER] Comprador: @${bs.buyer_username || 'usuario'} (${bs.buyer_name || 'Cliente'}) | Contacto: ${bs.buyer_contact || 'N/A'} | Artículos: ${itemsStr} | Total: $${parseFloat(bs.total_amount || 0).toFixed(2)} | Estado Venta: ${bs.status || 'pendiente'} | Plataforma: ${bs.platform || 'whatsapp'} | Fecha: ${dateStr}\n`;
                            });
                        }
                        if (sales) {
                            sales.forEach(s => {
                                let itemsStr = '';
                                if (Array.isArray(s.items)) {
                                    itemsStr = s.items.map(i => `${i.cart_quantity || i.qty || 1}x ${i.name || 'Prod'}`).join(', ');
                                } else {
                                    itemsStr = s.items || 'Productos';
                                }
                                const dateStr = s.created_at ? new Date(s.created_at).toLocaleDateString() : '';
                                dbContext += `- [VENTA PRODUCTO] Cliente: "${s.buyer_name}" (${s.buyer_contact || 'Sin tel.'}) | Artículos: ${itemsStr} | Total: $${parseFloat(s.total_amount || 0).toFixed(2)} | Estado de Pago: ${s.payment_status || 'Pagado Completo'} | Fecha: ${dateStr}\n`;
                            });
                        }
                    }
                }

                // 4. Fetch tracking records
                const { data: trackings } = await _supabase
                    .from('tracking')
                    .select('*')
                    .eq('user_id', targetStoreId)
                    .order('created_at', { ascending: false });

                if (trackings && trackings.length > 0) {
                    dbContext += '\n--- REGISTROS DE TRACKING Y GUÍAS DE ENVÍO DE LA TIENDA ---\n';
                    trackings.forEach(t => {
                        const guia = t.guia || t.tracking_number || 'Sin guía';
                        const paq = t.paqueteria || t.carrier || 'No especificada';
                        const cliente = t.nombre_cliente || t.seller_name || 'Sin contacto';
                        const dir = t.direction === 'received' ? 'Recibir (Compra/Proveedor)' : 'Enviar (Venta/Cliente)';
                        const status = t.status || 'pending';
                        const fechaE = t.fecha_envio || 'N/A';
                        const fechaL = t.fecha_llegada || 'N/A';
                        const url = t.tracking_url || '';
                        const detalles = t.detalles_pedido || '';

                        dbContext += `- [ID: ${t.id}] Guía: "${guia}" | Tipo: ${dir} | Paquetería: ${paq} | Contacto: "${cliente}" (${t.telefono || 'Sin tel.'}) | Ubicación: "${t.ubicacion || 'N/A'}" | Estado: ${status} | Envío: ${fechaE} | Llegada: ${fechaL} | Detalles: "${detalles}" | URL: ${url}\n`;
                    });
                }
                // 5. Fetch albums/folders and their card slots
                const { data: userAlbums } = await _supabase
                    .from('albums')
                    .select('id, title, is_public')
                    .eq('user_id', targetStoreId);

                if (userAlbums && userAlbums.length > 0) {
                    const visibleAlbums = isAdmin ? userAlbums : userAlbums.filter(a => a.is_public !== false);
                    const albumIds = visibleAlbums.map(a => a.id);
                    if (albumIds.length > 0) {
                        const { data: albumPages } = await _supabase
                            .from('pages')
                            .select('id, album_id')
                            .in('album_id', albumIds);

                        if (albumPages && albumPages.length > 0) {
                            const albumPageMap = {};
                            albumPages.forEach(p => {
                                const found = visibleAlbums.find(a => a.id === p.album_id);
                                if (found) albumPageMap[p.id] = found.title;
                            });

                            const { data: albumSlots } = await _supabase
                                .from('card_slots')
                                .select('*')
                                .in('page_id', albumPages.map(p => p.id))
                                .not('image_url', 'is', null);

                            if (albumSlots && albumSlots.length > 0) {
                                dbContext += '\n--- CARPETAS / ÁLBUMES Y CARTAS ---\n';
                                albumSlots.forEach(slot => {
                                    if (!albumPageMap[slot.page_id]) return;
                                    const albumTitle = albumPageMap[slot.page_id];
                                    const qty = slot.quantity !== undefined && slot.quantity !== null && slot.quantity !== '' ? parseInt(slot.quantity) : 1;
                                    if (!isAdmin && qty <= 0) return;
                                    const statusStr = qty <= 0 ? 'AGOTADO' : `Disponible (${qty} copias)`;
                                    if (isAdmin) {
                                        dbContext += `- [CARPETA] "${slot.name || 'Carta'}" | Carpeta/Álbum: "${albumTitle}" | Rareza: ${slot.rarity || '-'} | Expansión: ${slot.expansion || '-'} | Precio Venta: $${slot.price || 0} | Stock: ${qty} | Estado: ${statusStr}\n`;
                                    } else {
                                        dbContext += `- "${slot.name || 'Carta'}" | Carpeta: "${albumTitle}" | Rareza: ${slot.rarity || '-'} | Precio: $${slot.price || 0} | Stock: ${qty}\n`;
                                    }
                                });
                            }
                        }
                    }
                }

                // 6. Fetch investment vaults and their cards
                const { data: invCategories } = await _supabase
                    .from('investment_categories')
                    .select('*')
                    .eq('user_id', targetStoreId);
                const { data: invCards } = await _supabase
                    .from('investment_cards')
                    .select('*')
                    .eq('user_id', targetStoreId);

                if (invCategories && invCategories.length > 0) {
                    const visibleCategories = isAdmin ? invCategories : invCategories.filter(cat => cat.is_public !== false);
                    if (visibleCategories.length > 0) {
                        dbContext += '\n--- INVERSIONES / COLECCIONES ---\n';
                        visibleCategories.forEach(cat => {
                            const catCards = (invCards || []).filter(card => card.category_id === cat.id);
                            const lot = cat.total_purchase_cost ? ` | Lote Total: $${cat.total_purchase_cost}` : '';
                            dbContext += `- [COLECCIÓN] "${cat.name}"${lot}\n`;
                            catCards.forEach(card => {
                                const qty = card.quantity !== undefined && card.quantity !== null && card.quantity !== '' ? parseInt(card.quantity) : 1;
                                if (!isAdmin && (card.is_public === false || card.is_sold || qty <= 0)) return;
                                const setStr = card.set_name || card.set || '-';
                                if (isAdmin) {
                                    dbContext += `   * [INVERSIÓN] "${card.name}" | Colección: "${cat.name}" | Set: ${setStr} | Rareza: ${card.rarity || '-'} | Cantidad: ${qty} | Costo Compra: $${card.purchase_price || 0} | Valor Mercado: $${card.current_price || 0} | Precio Venta: $${card.sale_price || 0} | Vendida: ${card.is_sold ? 'Sí' : 'No'} | Disponible: ${card.is_available !== false ? 'Sí' : 'No'}\n`;
                                } else {
                                    dbContext += `   * "${card.name}" | Set: ${setStr} | Rareza: ${card.rarity || '-'} | Precio: $${card.sale_price || card.current_price || 0} | Stock: ${qty}\n`;
                                }
                            });
                        });
                    }
                }
                // 7. Fetch auctions and events
                const { data: auctions } = await _supabase
                    .from('subastas')
                    .select('*')
                    .eq('user_id', targetStoreId);
                if (auctions && auctions.length > 0) {
                    dbContext += '\n--- SUBASTAS ---\n';
                    auctions.forEach(a => {
                        if (!isAdmin && (a.is_public === false || !a.is_live)) return;
                        dbContext += `- "${a.title || a.name || 'Subasta'}" | Estado: ${a.is_live ? 'En vivo' : 'Cerrada'} | Puja actual: $${a.current_bid || a.current_price || 0} | Termina: ${a.end_date || 'N/A'}\n`;
                    });
                }

                const { data: events } = await _supabase
                    .from('events')
                    .select('*')
                    .eq('user_id', targetStoreId);
                if (events && events.length > 0) {
                    dbContext += '\n--- EVENTOS ---\n';
                    events.forEach(e => {
                        if (!isAdmin && e.is_public === false) return;
                        dbContext += `- "${e.name || e.title || 'Evento'}" | Fecha: ${e.event_date || e.date || 'N/A'} | Lugar: ${e.location || e.ubicacion || 'N/A'} | ${e.description ? String(e.description).slice(0, 160) : ''}\n`;
                    });
                }

                // 8. Fetch decks, wishlist and accessories
                const { data: decks } = await _supabase
                    .from('decks')
                    .select('id, name')
                    .eq('user_id', targetStoreId);
                if (decks && decks.length > 0) {
                    dbContext += '\n--- DECKS / MAZOS ---\n';
                    decks.forEach(d => { dbContext += `- "${d.name || 'Deck'}"\n`; });
                }

                const { data: wishlist } = await _supabase
                    .from('wishlist')
                    .select('name, rarity, quantity, obtained, list_index')
                    .eq('user_id', targetStoreId);
                if (wishlist && wishlist.length > 0) {
                    dbContext += '\n--- WISHLIST / CARTAS BUSCADAS ---\n';
                    wishlist.forEach(w => {
                        dbContext += `- "${w.name || 'Carta'}" | Rareza: ${w.rarity || '-'} | Cantidad: ${w.quantity || 1} | Obtenida: ${w.obtained ? 'Sí' : 'No'}\n`;
                    });
                }

                const { data: accessories } = await _supabase
                    .from('accessories')
                    .select('*')
                    .eq('user_id', targetStoreId);
                if (accessories && accessories.length > 0) {
                    dbContext += '\n--- ACCESORIOS ---\n';
                    accessories.forEach(acc => {
                        if (!isAdmin && acc.is_public === false) return;
                        dbContext += `- "${acc.name || 'Accesorio'}" | Tipo: ${acc.type || acc.category || '-'} | Precio: $${acc.price || 0} | Stock: ${acc.stock !== undefined ? acc.stock : (acc.quantity !== undefined ? acc.quantity : 1)}\n`;
                    });
                }

                // 9. Clients (admin only)
                if (isAdmin) {
                    const { data: clientes } = await _supabase
                        .from('clientes')
                        .select('*')
                        .eq('user_id', targetStoreId);
                    if (clientes && clientes.length > 0) {
                        dbContext += '\n--- CLIENTES ---\n';
                        clientes.forEach(c => {
                            dbContext += `- "${c.nombre || 'Cliente'}" | Total: $${c.precio_total || 0} | Estado: ${c.status || '-'} | Detalles: ${c.detalles ? String(c.detalles).slice(0, 120) : '-'}\n`;
                        });
                    }
                }
                } catch (e) {
                    console.warn("Failed to build store context:", e);
                }
                if (dbContext) {
                    storeContextCache = { key: cacheKey, text: dbContext, ts: Date.now(), names: extractContextNames(dbContext) };
                }
            }
        }

        const payload = {
            message: text,
            image_base64: imageBase64,
            is_admin: isAdmin,
            store_id: targetStoreId,
            db_context: dbContext,
            context_mode: dbContext ? 'store' : 'general',
            conversation_history: window.botConversationHistory
        };

        const { data, error } = await _supabase.functions.invoke('spirit-chat', {
            body: payload
        });

        $('#michatbot-loading').remove();

        if (error) {
            console.error("Error Edge Function spirit-chat:", error);
            const errReply = "Ocurrió un inconveniente al procesar tu solicitud. Intenta de nuevo en unos momentos.";
            addBotMessage(errReply);
            window.botInstance.say(errReply);
            return;
        }

        if (data && data.reply) {
            const cleanText = removeEmojis(data.reply);
            addBotMessage(formatMarkdownResponse(cleanText));
            window.botInstance.say(cleanText);

            // Update conversation history for multi-turn chat (keep only text parts)
            if (text) {
                window.botConversationHistory.push({ role: "user", parts: [{ text }] });
                window.botConversationHistory.push({ role: "model", parts: [{ text: cleanText }] });
            }

            // Cap conversation history to last 16 turns (8 pairs) to keep context light and relevant
            if (window.botConversationHistory.length > 16) {
                window.botConversationHistory = window.botConversationHistory.slice(-16);
            }

            // If an administrative creation/update happened, refresh page UI in real-time across all HTML views
            if (isAdmin) {
                if (typeof loadAlbums === 'function') loadAlbums();
                if (typeof loadDecks === 'function') loadDecks();
                if (typeof loadProducts === 'function') loadProducts();
                if (typeof loadWishlist === 'function') loadWishlist();
                if (typeof loadInvestments === 'function') loadInvestments();
                if (typeof loadAuctions === 'function') loadAuctions();
                if (typeof loadClaims === 'function') loadClaims();
                if (typeof loadLearnItems === 'function') loadLearnItems();
                if (typeof loadSealedProducts === 'function') loadSealedProducts();
                if (typeof loadEvents === 'function') loadEvents();
                if (typeof loadTracking === 'function') loadTracking();

                // Dispatch global real-time event for UI sync
                window.dispatchEvent(new CustomEvent('viking_data_changed', {
                    detail: { timestamp: Date.now() }
                }));
            }
        } else if (data && data.error) {
            const errText = removeEmojis(data.error);
            addBotMessage(errText);
            window.botInstance.say(errText);
        } else {
            const fallbackText = "No recibí respuesta del servidor.";
            addBotMessage(fallbackText);
            window.botInstance.say(fallbackText);
        }
    } catch (err) {
        $('#michatbot-loading').remove();
        console.error("Error mandando mensaje a chatbot IA:", err);
        const catchText = "Ocurrió un error al procesar tu mensaje.";
        addBotMessage(catchText);
        window.botInstance.say(catchText);
    }
}

function removeEmojis(str) {
    if (!str) return "";
    return str.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim();
}

function formatMarkdownResponse(text) {
    if (!text) return "";

    let formatted = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.*?)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\n\n/g, "<br><br>")
        .replace(/\n/g, "<br>");

    return formatted;
}

let cleanupMobileViewportEvents = null;

function openMichatbotChat() {
    window.isBotBubblePersistent = false;
    $('#michatbot-bubble').fadeOut(300);
    $('#chat-gltf-bubble').fadeOut(300);

    const $container = $('#michatbot-chat-container');
    $container.css('display', 'flex').hide().fadeIn(300);
    $('#michatbot-menu').fadeOut(250);

    // Pause the background companion viewer rotation while chat is open to save GPU
    const mainV = document.getElementById('michatbot-viewer');
    if (mainV) {
        mainV.removeAttribute('auto-rotate');
    }

    if (window.currentSpirit) {
        $('#michatbot-header-name').text(window.currentSpirit.name || "VikingTCG");
        if (window.currentSpirit.gltf_url) {
            const $chatWrapper = $('#chat-gltf-viewer-wrapper');
            // Phones reuse the single viewer (one WebGL context) instead of
            // creating a second one for the same model.
            if (useMobileViewer() && window.MichatbotMobile3D.moveTo($chatWrapper[0])) {
                window.MichatbotMobile3D.resume();
                window.MichatbotMobile3D.setAutoRotate(true);
            } else if (isLowPowerDevice() && movePrimaryViewerTo('#chat-gltf-viewer-wrapper')) {
                const mv = document.getElementById('michatbot-viewer');
                if (mv && !mv.hasAttribute('auto-rotate')) mv.setAttribute('auto-rotate', '');
            } else if (!$chatWrapper.find('model-viewer').length) {
                $chatWrapper.html(`
                    <model-viewer
                        src="${window.currentSpirit.gltf_url}"
                        auto-rotate
                        camera-controls
                        ${primaryViewerQualityAttrs()}
                        exposure="1.2"
                        interaction-prompt="none"
                        disable-zoom
                        disable-pan
                        camera-orbit="auto 75deg auto"
                        style="width: 100%; height: 100%; background-color: transparent !important;"
                        loading="eager">
                    </model-viewer>
                `);
            }
        }
    }


    setupMobileViewportKeyboardHandling();
}

function closeMichatbotChat() {
    $('#michatbot-chat-container').fadeOut(250, function() {
        const $chatViewerWrapper = $('#chat-gltf-viewer-wrapper');
        // On phones the single viewer was borrowed for the chat stage; return it
        // so its WebGL context survives (avoids a fresh load on every open).
        if (useMobile3D()) {
            window.MichatbotMobile3D.moveTo($('#michatbot-model-container')[0]);
        } else if ($chatViewerWrapper.find('#michatbot-viewer').length) {
            returnPrimaryViewerHome();
        } else {
            // Free WebGL context immediately when chat modal is closed
            const chatViewer = $chatViewerWrapper.find('model-viewer')[0];
            if (chatViewer) {
                try {
                    chatViewer.removeAttribute('src');
                } catch (e) {}
            }
            $chatViewerWrapper.empty();
        }

        // Resume main companion auto-rotate
        const mainV = document.getElementById('michatbot-viewer');
        if (mainV && !mainV.hasAttribute('auto-rotate')) {
            mainV.setAttribute('auto-rotate', '');
        }
    });
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
    resetMobileViewportChatLayout();
}

function setupMobileViewportKeyboardHandling() {
    const isMobile = window.innerWidth <= 640 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (!isMobile) return;

    const container = document.getElementById('michatbot-chat-container');
    const input = document.getElementById('michatbot-chat-input');
    if (!container) return;

    if (cleanupMobileViewportEvents) {
        cleanupMobileViewportEvents();
    }

    const updateLayout = () => {
        if (!container || $(container).is(':hidden')) return;

        if (window.visualViewport) {
            const viewport = window.visualViewport;
            container.style.position = 'fixed';
            container.style.top = viewport.offsetTop + 'px';
            container.style.left = viewport.offsetLeft + 'px';
            container.style.width = viewport.width + 'px';
            container.style.height = viewport.height + 'px';
            container.style.maxHeight = viewport.height + 'px';
            container.style.bottom = 'auto';
            container.style.right = 'auto';

            window.scrollTo(0, 0);
            document.body.scrollTop = 0;
        }

        const $c = $('#michatbot-chat-messages');
        if ($c.length) {
            $c.scrollTop($c[0].scrollHeight);
        }
    };

    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', updateLayout);
        window.visualViewport.addEventListener('scroll', updateLayout);
    }

    const handleFocus = () => {
        setTimeout(updateLayout, 50);
        setTimeout(updateLayout, 150);
        setTimeout(updateLayout, 300);
        setTimeout(updateLayout, 500);
    };

    if (input) {
        input.addEventListener('focus', handleFocus);
        input.addEventListener('click', handleFocus);
        input.addEventListener('touchstart', handleFocus, { passive: true });
    }

    cleanupMobileViewportEvents = () => {
        if (window.visualViewport) {
            window.visualViewport.removeEventListener('resize', updateLayout);
            window.visualViewport.removeEventListener('scroll', updateLayout);
        }
        if (input) {
            input.removeEventListener('focus', handleFocus);
            input.removeEventListener('click', handleFocus);
            input.removeEventListener('touchstart', handleFocus);
        }
    };

    updateLayout();
}

function resetMobileViewportChatLayout() {
    if (cleanupMobileViewportEvents) {
        cleanupMobileViewportEvents();
        cleanupMobileViewportEvents = null;
    }
    const container = document.getElementById('michatbot-chat-container');
    if (container) {
        container.style.top = '';
        container.style.left = '';
        container.style.width = '';
        container.style.height = '';
        container.style.maxHeight = '';
    }
}

function addUserMessage(text, imageBase64 = null) {
    const $c = $('#michatbot-chat-messages');
    const $msg = $('<div class="msg-user"></div>');
    if (imageBase64) {
        $msg.append(`<img src="${imageBase64}" alt="Imagen enviada">`);
    }
    if (text) {
        $msg.append(document.createTextNode(text));
    }
    $c.append($msg);
    $c.scrollTop($c[0].scrollHeight);
}

function addBotMessage(htmlContent) {
    const $c = $('#michatbot-chat-messages');
    const $msg = $('<div class="msg-bot"></div>').html(htmlContent);
    $c.append($msg);
    $c.scrollTop($c[0].scrollHeight);
}

function makeMichatbotDraggable() {
    const w = document.getElementById('companion-wrapper');
    const h = document.getElementById('michatbot-drag-handle');
    if (!w || !h) return;

    let isDragging = false;
    let startX, startY, initX, initY;

    h.addEventListener('pointerdown', (e) => {
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        const rect = w.getBoundingClientRect();
        initX = rect.left;
        initY = rect.top;
        h.setPointerCapture(e.pointerId);
        h.style.cursor = 'grabbing';
        $('body').addClass('michatbot-dragging-active');
        e.preventDefault();
    });

    window.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        let nx = initX + dx;
        let ny = initY + dy;

        nx = Math.max(0, Math.min(window.innerWidth - w.offsetWidth, nx));
        ny = Math.max(0, Math.min(window.innerHeight - w.offsetHeight, ny));

        w.style.left = nx + 'px';
        w.style.top = ny + 'px';
        w.style.bottom = 'auto';
        w.style.right = 'auto';
        w.style.margin = '0';
    });

    window.addEventListener('pointerup', (e) => {
        if (!isDragging) return;
        isDragging = false;
        h.style.cursor = 'grab';
        $('body').removeClass('michatbot-dragging-active');
    });
}

async function checkAuctionStatusOnLoad() {
    if (typeof _supabase === 'undefined') return;
    const isAuction = /subastas|public/.test(window.location.pathname);
    if (!isAuction) return;
    const uid = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : (localStorage.getItem('tcg_session') ? JSON.parse(localStorage.getItem('tcg_session')).id : null);
    if (!uid) return;
    try {
        const isPublicSpace = window.location.pathname.includes('public.html') || !!window.currentStoreId;
        const oid = (isPublicSpace && window.currentStoreId) ? window.currentStoreId : ((typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : null);
        if (!oid) return;
        const { data: auctions } = await _supabase.from('subastas').select('id').eq('user_id', oid).eq('status', 'active');
        if (!auctions?.length) return;
        const ids = auctions.map(a => a.id);
        const { data: bids } = await _supabase.from('subastas_pujas').select('*').in('subasta_id', ids).eq('bidder_id', uid);
        if (!bids?.length) return;
        const topBids = {}; bids.forEach(b => { if(!topBids[b.subasta_id] || b.amount > topBids[b.subasta_id].amount) topBids[b.subasta_id] = b; });
        let win = 0, lose = 0;
        for (const aid of Object.keys(topBids)) { const { data: top } = await _supabase.from('subastas_pujas').select('amount').eq('subasta_id', aid).order('amount', { ascending: false }).limit(1).maybeSingle(); if (top?.amount === topBids[aid].amount) win++; else lose++; }
        if (win > 0 && lose === 0) window.botInstance.say(`Vas ganando en ${win} subasta(s)`); else if (lose > 0) window.botInstance.say(`Atención: Te han superado en ${lose} subasta(s)`);
    } catch (e) {}
}

function setupProactiveEventObservers() {
    // 1. Initial page load context evaluation trigger (page_load)
    setTimeout(() => {
        if (window.ProactiveAssistant) {
            window.ProactiveAssistant.trigger('page_load', {
                url: window.location.href,
                referrer: document.referrer
            }, 3000);
        }
    }, 4000);

    // 2. Observe album creation / editing modal opens
    $(document).on('click', '#btn-add-album, .album-slot, #btn-open-slot-modal, [data-target="#slot-modal"], [data-target="#album-modal"]', function() {
        if (window.ProactiveAssistant) {
            window.ProactiveAssistant.trigger('album_editing', {
                target_element: this.id || this.className,
                action: 'open_album_modal'
            }, 1000);
        }
    });

    // 3. Observe deck building interactions
    $(document).on('click', '#btn-create-deck, #btn-add-deck, .btn-testear-animated, #nexus-filter-format, .deck-card-item', function() {
        if (window.ProactiveAssistant) {
            window.ProactiveAssistant.trigger('deck_building', {
                target_element: this.id || this.className,
                action: 'deck_builder_interaction'
            }, 1000);
        }
    });

    // 4. Observe catalog editing / wishlist / sealed products / preorder acquisition interactions
    $(document).on('click', '#btn-add-wishlist, #btn-add-product, .btn-add-sealed-modern, #btn-create-inv-card, .btn-add-preorder-cart', function() {
        invalidateStoreContext();
        if (window.ProactiveAssistant) {
            const isPreorder = $(this).hasClass('btn-add-preorder-cart');
            window.ProactiveAssistant.trigger(isPreorder ? 'new_preorder_acquired' : 'catalog_editing', {
                target_element: this.id || this.className,
                action: isPreorder ? 'preorder_purchased_or_reserved' : 'catalog_or_investment_action'
            }, 1000);
        }
    });
}

// Pause the 3D scene while the tab is hidden. Leaving it rendering in the
// background is a common cause of context loss on phones, because the GPU
// reclaims contexts from background pages first.
document.addEventListener('visibilitychange', () => {
    // Pause/resume the mobile Three.js viewer too (it renders on demand).
    if (useMobile3D()) {
        if (document.hidden) window.MichatbotMobile3D.pause();
        else window.MichatbotMobile3D.resume();
    }
    const viewers = document.querySelectorAll('model-viewer');
    if (!viewers.length) return;
    viewers.forEach((viewer) => {
        try {
            if (document.hidden) {
                if (viewer.hasAttribute('auto-rotate')) {
                    viewer.dataset.wasAutoRotate = 'true';
                    viewer.removeAttribute('auto-rotate');
                }
            } else if (viewer.dataset.wasAutoRotate === 'true') {
                viewer.setAttribute('auto-rotate', '');
                delete viewer.dataset.wasAutoRotate;
            }
        } catch (e) {}
    });
});

// Clean up GPU memory & secondary WebGL contexts when navigating between HTML pages
const cleanupOnPageExit = () => {
    try {
        if (window.MichatbotMobile3D) window.MichatbotMobile3D.release();
        const viewers = document.querySelectorAll('model-viewer');
        viewers.forEach(v => {
            try {
                v.removeAttribute('auto-rotate');
                // Remove secondary modal viewers completely to release WebGL contexts immediately
                if (v.id !== 'michatbot-viewer') {
                    v.removeAttribute('src');
                    v.remove();
                }
            } catch (e) {}
        });
    } catch (e) {}
};

window.addEventListener('pagehide', cleanupOnPageExit);
window.addEventListener('beforeunload', cleanupOnPageExit);

// El botón atrás puede restaurar la página desde el bfcache: los scripts no se
// vuelven a ejecutar, el pagehide liberó los visores 3D y el asistente queda
// como estaba en esa sesión. Se reconstruye y se revalida contra la BD.
window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    initMichatbot(true);
});

// Si una lectura falló (red intermitente, token refrescándose...), se reintenta
// al volver a la pestaña o al recuperar conexión, sin obligar a recargar.
document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (spiritRevalidateRetries > 0) revalidateSpiritFromDb({ force: true });
    else revalidateSpiritFromDb({ minInterval: 60000 });
});
window.addEventListener('online', () => revalidateSpiritFromDb({ force: true }));

$(document).ready(() => {
    if (document.body.getAttribute('data-chatbot') === 'off') return;
    initMichatbot();
    setupProactiveEventObservers();
});
