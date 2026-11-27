        // URLs de audio libre (Mixkit - uso permitido en proyectos)
        const SOUNDS = [
            {
                id: "rain",
                name: "Lluvia suave",
                icon: "🌧️",
                desc: "Lluvia constante para estudiar o dormir.",
                url: "https://assets.mixkit.co/active_storage/sfx/2393/2393-preview.mp3",
                fallback: "rain"
            },
            {
                id: "waves",
                name: "Olas del mar",
                icon: "🌊",
                desc: "Oleaje rítmico para bajar la ansiedad.",
                url: "https://assets.mixkit.co/active_storage/sfx/2390/2390-preview.mp3",
                fallback: "waves"
            },
            {
                id: "forest",
                name: "Bosque",
                icon: "🌲",
                desc: "Ambiente natural con textura suave.",
                url: "https://assets.mixkit.co/active_storage/sfx/1211/1211-preview.mp3",
                fallback: "forest"
            },
            {
                id: "fire",
                name: "Fogata",
                icon: "🔥",
                desc: "Crepitar cálido para noches de estudio.",
                url: "https://assets.mixkit.co/active_storage/sfx/2515/2515-preview.mp3",
                fallback: "fire"
            },
            {
                id: "birds",
                name: "Pájaros",
                icon: "🐦",
                desc: "Aves al amanecer, ambiente ligero.",
                url: "https://assets.mixkit.co/active_storage/sfx/1226/1226-preview.mp3",
                fallback: "birds"
            },
            {
                id: "stream",
                name: "Arroyo",
                icon: "💧",
                desc: "Agua corriendo, muy relajante.",
                url: "https://assets.mixkit.co/active_storage/sfx/2394/2394-preview.mp3",
                fallback: "stream"
            },
            {
                id: "thunder",
                name: "Tormenta lejana",
                icon: "⛈️",
                desc: "Truenos suaves de fondo.",
                url: "https://assets.mixkit.co/active_storage/sfx/1205/1205-preview.mp3",
                fallback: "thunder"
            },
            {
                id: "night",
                name: "Noche de campo",
                icon: "🌙",
                desc: "Ambiente nocturno tranquilo.",
                url: "https://assets.mixkit.co/active_storage/sfx/2399/2399-preview.mp3",
                fallback: "night"
            },
            {
                id: "white",
                name: "Ruido blanco",
                icon: "⚪",
                desc: "Enmascara distracciones (generado).",
                url: null,
                fallback: "white"
            },
            {
                id: "brown",
                name: "Ruido marrón",
                icon: "🟤",
                desc: "Más grave y suave que el blanco.",
                url: null,
                fallback: "brown"
            },
            {
                id: "piano",
                name: "Piano suave",
                icon: "🎹",
                desc: "Acorde ambiental generado.",
                url: null,
                fallback: "piano"
            },
            {
                id: "bowl",
                name: "Cuenco tibetano",
                icon: "🔔",
                desc: "Tono resonante para meditar.",
                url: "https://assets.mixkit.co/active_storage/sfx/2004/2004-preview.mp3",
                fallback: "bowl"
            }
        ];

        const players = {}; // id -> { audio, gainNode, source, type }
        let audioCtx = null;

        function ensureCtx() {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === "suspended") audioCtx.resume();
            return audioCtx;
        }

        // --- Generadores de respaldo (cada uno suena diferente) ---
        function noiseBuffer(ctx, type) {
            const len = ctx.sampleRate * 3;
            const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            let last = 0;
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                if (type === "brown") {
                    last = (last + 0.02 * white) / 1.02;
                    data[i] = last * 3.5;
                } else if (type === "pink") {
                    // aproximación simple
                    last = 0.98 * last + 0.02 * white;
                    data[i] = (white + last) * 0.5;
                } else {
                    data[i] = white;
                }
            }
            return buffer;
        }

        function startFallback(id, kind, volume) {
            const ctx = ensureCtx();
            const gain = ctx.createGain();
            gain.gain.value = volume;
            gain.connect(ctx.destination);

            if (kind === "piano") {
                const freqs = [261.63, 329.63, 392.0, 523.25];
                const oscs = freqs.map((f, i) => {
                    const o = ctx.createOscillator();
                    o.type = "sine";
                    o.frequency.value = f;
                    const g = ctx.createGain();
                    g.gain.value = 0.04 - i * 0.005;
                    o.connect(g);
                    g.connect(gain);
                    o.start();
                    return o;
                });
                players[id] = { type: "fallback", stop: () => oscs.forEach(o => { try { o.stop(); } catch(e) {} }), gain };
                return;
            }

            if (kind === "bowl") {
                const o = ctx.createOscillator();
                o.type = "sine";
                o.frequency.value = 220;
                const o2 = ctx.createOscillator();
                o2.type = "sine";
                o2.frequency.value = 330;
                const g = ctx.createGain();
                g.gain.value = 0.08;
                o.connect(g); o2.connect(g); g.connect(gain);
                o.start(); o2.start();
                players[id] = { type: "fallback", stop: () => { try { o.stop(); o2.stop(); } catch(e) {} }, gain };
                return;
            }

            // lluvia / olas / fuego etc. con filtros distintos
            const src = ctx.createBufferSource();
            const bufType = (kind === "brown" || kind === "white") ? kind : "pink";
            src.buffer = noiseBuffer(ctx, bufType === "white" ? "white" : bufType === "brown" ? "brown" : "pink");
            src.loop = true;

            const filter = ctx.createBiquadFilter();
            if (kind === "rain" || kind === "stream") {
                filter.type = "bandpass"; filter.frequency.value = 1200; filter.Q.value = 0.6;
            } else if (kind === "waves") {
                filter.type = "lowpass"; filter.frequency.value = 500;
            } else if (kind === "fire") {
                filter.type = "highpass"; filter.frequency.value = 800;
            } else if (kind === "forest" || kind === "birds" || kind === "night") {
                filter.type = "bandpass"; filter.frequency.value = 2000; filter.Q.value = 0.8;
            } else if (kind === "thunder") {
                filter.type = "lowpass"; filter.frequency.value = 200;
            } else {
                filter.type = "lowpass"; filter.frequency.value = 1000;
            }

            // LFO suave para olas / lluvia
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.frequency.value = kind === "waves" ? 0.15 : 0.08;
            lfoGain.gain.value = kind === "waves" ? 0.15 : 0.05;
            lfo.connect(lfoGain);
            lfoGain.connect(gain.gain);
            lfo.start();

            src.connect(filter);
            filter.connect(gain);
            src.start();

            players[id] = {
                type: "fallback",
                stop: () => {
                    try { src.stop(); } catch(e) {}
                    try { lfo.stop(); } catch(e) {}
                },
                gain
            };
        }

        function startUrl(id, url, volume) {
            const audio = new Audio(url);
            audio.loop = true;
            audio.volume = volume;
            audio.crossOrigin = "anonymous";
            const p = audio.play();
            if (p && p.catch) {
                p.catch(() => {
                    // si falla la URL, fallback
                    const s = SOUNDS.find(x => x.id === id);
                    startFallback(id, s.fallback, volume);
                    setActive(id, true);
                    updateNow();
                });
            }
            players[id] = {
                type: "url",
                audio,
                stop: () => { audio.pause(); audio.currentTime = 0; }
            };
        }

        function toggle(id) {
            if (players[id]) {
                players[id].stop();
                delete players[id];
                setActive(id, false);
                updateNow();
                return;
            }
            const s = SOUNDS.find(x => x.id === id);
            const vol = parseFloat(document.getElementById("vol-" + id).value);
            if (s.url) startUrl(id, s.url, vol);
            else startFallback(id, s.fallback, vol);
            setActive(id, true);
            updateNow();
        }

        function setVol(id, v) {
            const vol = parseFloat(v);
            const p = players[id];
            if (!p) return;
            if (p.audio) p.audio.volume = vol;
            if (p.gain) p.gain.gain.value = vol;
        }

        function stopAll() {
            Object.keys(players).forEach(id => {
                players[id].stop();
                delete players[id];
                setActive(id, false);
            });
            updateNow();
        }

        function setActive(id, on) {
            const card = document.getElementById("card-" + id);
            const btn = card.querySelector("button");
            if (on) {
                card.classList.add("active");
                btn.textContent = "Detener";
            } else {
                card.classList.remove("active");
                btn.textContent = "Reproducir";
            }
        }

        function updateNow() {
            const ids = Object.keys(players);
            const names = ids.map(id => SOUNDS.find(s => s.id === id).name);
            document.getElementById("nowPlaying").textContent = names.length ? names.join(" · ") : "Ninguno";
        }

        // Render cards
        const grid = document.getElementById("soundGrid");
        grid.innerHTML = SOUNDS.map(s => `
            <div class="sound-card" id="card-${s.id}">
                <div class="sound-icon">${s.icon}</div>
                <h3>${s.name}</h3>
                <p>${s.desc}</p>
                <button class="btn-secundario" type="button" onclick="toggle('${s.id}')">Reproducir</button>
                <div class="volume-row">
                    <span>Vol</span>
                    <input type="range" id="vol-${s.id}" min="0" max="1" step="0.05" value="0.45"
                           oninput="setVol('${s.id}', this.value)">
                </div>
            </div>
        `).join("");
    
