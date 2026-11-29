        // Todos los sonidos se generan en el navegador con Web Audio API
        // (nada depende de archivos externos: no hay descargas, no se puede caer un link).
        const SOUNDS = [
            { id: "rain", name: "Lluvia suave", icon: "🌧️", desc: "Lluvia constante para estudiar o dormir.", kind: "rain" },
            { id: "waves", name: "Olas del mar", icon: "🌊", desc: "Oleaje rítmico para bajar la ansiedad.", kind: "waves" },
            { id: "forest", name: "Bosque", icon: "🌲", desc: "Un árbol crujiendo y pajaritos a lo lejos.", kind: "forest" },
            { id: "fire", name: "Fogata", icon: "🔥", desc: "Madera crepitando, como junto al fuego.", kind: "fire" },
            { id: "birds", name: "Pájaros", icon: "🐦", desc: "Aves cantando al amanecer.", kind: "birds" },
            { id: "stream", name: "Arroyo", icon: "💧", desc: "Agua corriendo, muy relajante.", kind: "stream" },
            { id: "thunder", name: "Tormenta lejana", icon: "⛈️", desc: "Truenos suaves y lejanos, no ahogados.", kind: "thunder" },
            { id: "night", name: "Noche de campo", icon: "🌙", desc: "Grillos y ambiente nocturno tranquilo.", kind: "night" },
            { id: "white", name: "Ruido blanco", icon: "⚪", desc: "Enmascara distracciones.", kind: "white" },
            { id: "brown", name: "Ruido marrón", icon: "🟤", desc: "Más grave y suave que el blanco.", kind: "brown" },
            { id: "piano", name: "Piano suave", icon: "🎹", desc: "Tonada ambiental lenta, con eco.", kind: "piano" },
            { id: "bowl", name: "Cuenco tibetano", icon: "🔔", desc: "Tono resonante para meditar.", kind: "bowl" }
        ];

        const players = {}; // id -> { stop, gain }
        let audioCtx = null;

        function ensureCtx() {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === "suspended") audioCtx.resume();
            return audioCtx;
        }

        function rand(min, max) { return min + Math.random() * (max - min); }

        // ---------- Ruido base ----------
        function noiseBuffer(ctx, type, seconds = 4) {
            const len = Math.floor(ctx.sampleRate * seconds);
            const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            let last = 0;
            let b0 = 0, b1 = 0, b2 = 0; // para rosa (aproximación Paul Kellet, simplificada)
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                if (type === "brown") {
                    last = (last + 0.02 * white) / 1.02;
                    data[i] = last * 3.5;
                } else if (type === "pink") {
                    b0 = 0.99886 * b0 + white * 0.0555179;
                    b1 = 0.99332 * b1 + white * 0.0750759;
                    b2 = 0.96900 * b2 + white * 0.1538520;
                    data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.25;
                } else {
                    data[i] = white;
                }
            }
            return buffer;
        }

        function loopingNoise(ctx, type, seconds = 4) {
            const src = ctx.createBufferSource();
            src.buffer = noiseBuffer(ctx, type, seconds);
            src.loop = true;
            return src;
        }

        // ---------- Utilidades de "un disparo" (crujidos, chasquidos, chirridos...) ----------
        function burstNoise(ctx, dest, { start, duration, filterType = "bandpass", freq = 1000, q = 1, peak = 0.3, attack = 0.005 }) {
            const src = ctx.createBufferSource();
            src.buffer = noiseBuffer(ctx, "white", duration + 0.05);
            const filt = ctx.createBiquadFilter();
            filt.type = filterType;
            filt.frequency.value = freq;
            filt.Q.value = q;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, start);
            g.gain.linearRampToValueAtTime(peak, start + attack);
            g.gain.exponentialRampToValueAtTime(0.001, start + duration);
            src.connect(filt);
            filt.connect(g);
            g.connect(dest);
            src.start(start);
            src.stop(start + duration + 0.05);
        }

        function tone(ctx, dest, { type = "sine", freq = 440, start, duration, peak = 0.2, attack = 0.01, glideTo = null }) {
            const o = ctx.createOscillator();
            o.type = type;
            o.frequency.setValueAtTime(freq, start);
            if (glideTo) o.frequency.linearRampToValueAtTime(glideTo, start + duration);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, start);
            g.gain.linearRampToValueAtTime(peak, start + attack);
            g.gain.exponentialRampToValueAtTime(0.0008, start + duration);
            o.connect(g);
            g.connect(dest);
            o.start(start);
            o.stop(start + duration + 0.05);
        }

        // Programador recursivo de eventos aleatorios; se detiene solo con stopRef.stopped = true
        function scheduleLoop(ctx, stopRef, minMs, maxMs, fn) {
            function tick() {
                if (stopRef.stopped) return;
                try { fn(); } catch (e) {}
                const wait = rand(minMs, maxMs);
                stopRef.timer = setTimeout(tick, wait);
            }
            stopRef.timer = setTimeout(tick, rand(minMs, maxMs));
        }

        function clearLoop(stopRef) {
            stopRef.stopped = true;
            if (stopRef.timer) clearTimeout(stopRef.timer);
        }

        // ---------- Generadores por tipo ----------
        function buildSound(ctx, kind, masterGain) {
            const nodes = [];     // nodos continuos a detener
            const loops = [];     // stopRefs de scheduleLoop a cancelar

            function bed(type, filterType, freq, q, lfoRate, lfoDepth, bedGainVal = 1) {
                const src = loopingNoise(ctx, type);
                const filt = ctx.createBiquadFilter();
                filt.type = filterType;
                filt.frequency.value = freq;
                filt.Q.value = q;
                const bedGain = ctx.createGain();
                bedGain.gain.value = bedGainVal;
                src.connect(filt);
                filt.connect(bedGain);
                bedGain.connect(masterGain);
                src.start();
                nodes.push(src);
                if (lfoRate) {
                    const lfo = ctx.createOscillator();
                    const lfoGain = ctx.createGain();
                    lfo.frequency.value = lfoRate;
                    lfoGain.gain.value = lfoDepth;
                    lfo.connect(lfoGain);
                    lfoGain.connect(bedGain.gain);
                    lfo.start();
                    nodes.push(lfo);
                }
                return { filt, bedGain };
            }

            switch (kind) {
                case "rain": {
                    bed("pink", "bandpass", 1300, 0.7, 0.07, 0.04, 0.9);
                    break;
                }

                case "stream": {
                    bed("pink", "bandpass", 1600, 0.9, 0.5, 0.08, 0.85);
                    break;
                }

                case "waves": {
                    // Oleaje: el filtro Y el volumen suben y bajan juntos, lento e irregular,
                    // simulando que la ola se acerca (más brillante/fuerte) y se retira.
                    const src = loopingNoise(ctx, "pink");
                    const filt = ctx.createBiquadFilter();
                    filt.type = "lowpass";
                    filt.frequency.value = 500;
                    const bedGain = ctx.createGain();
                    bedGain.gain.value = 0.9;
                    src.connect(filt); filt.connect(bedGain); bedGain.connect(masterGain);
                    src.start();
                    nodes.push(src);

                    const lfo = ctx.createOscillator();
                    lfo.type = "sine";
                    lfo.frequency.value = 0.12; // una ola cada ~8s
                    const lfoGainVol = ctx.createGain();
                    lfoGainVol.gain.value = 0.35;
                    lfo.connect(lfoGainVol);
                    lfoGainVol.connect(bedGain.gain);

                    const lfoFilt = ctx.createGain();
                    lfoFilt.gain.value = 700; // mueve el cutoff entre ~ -200 y 1200 Hz
                    lfo.connect(lfoFilt);
                    lfoFilt.connect(filt.frequency);
                    lfo.start();
                    nodes.push(lfo);
                    break;
                }

                case "forest": {
                    // cama suave de viento entre hojas, muy baja
                    bed("pink", "bandpass", 2200, 0.6, 0.1, 0.02, 0.22);

                    // árbol crujiendo: quejido grave con glissando y temblor, irregular
                    const creakRef = { stopped: false };
                    scheduleLoop(ctx, creakRef, 4000, 10000, () => {
                        const t0 = ctx.currentTime + 0.05;
                        const dur = rand(0.5, 1.1);
                        const o = ctx.createOscillator();
                        o.type = "sawtooth";
                        const base = rand(90, 160);
                        o.frequency.setValueAtTime(base, t0);
                        o.frequency.linearRampToValueAtTime(base * rand(1.2, 1.6), t0 + dur * 0.6);
                        o.frequency.linearRampToValueAtTime(base * 0.9, t0 + dur);
                        const lp = ctx.createBiquadFilter();
                        lp.type = "lowpass";
                        lp.frequency.value = 500;
                        const g = ctx.createGain();
                        g.gain.setValueAtTime(0, t0);
                        g.gain.linearRampToValueAtTime(0.18, t0 + 0.08);
                        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
                        o.connect(lp); lp.connect(g); g.connect(masterGain);
                        o.start(t0); o.stop(t0 + dur + 0.1);
                    });
                    loops.push(creakRef);

                    // pajaritos a lo lejos: suaves y esporádicos, con un poco de reverb simulada (lowpass)
                    const birdRef = { stopped: false };
                    const farFilter = ctx.createBiquadFilter();
                    farFilter.type = "lowpass";
                    farFilter.frequency.value = 3200;
                    farFilter.connect(masterGain);
                    scheduleLoop(ctx, birdRef, 3000, 9000, () => {
                        const t0 = ctx.currentTime + 0.05;
                        const base = rand(1800, 2600);
                        for (let i = 0; i < 2 + Math.floor(rand(0, 2)); i++) {
                            const start = t0 + i * 0.12;
                            tone(ctx, farFilter, {
                                type: "sine", freq: base, glideTo: base * rand(1.1, 1.3),
                                start, duration: 0.09, peak: 0.05, attack: 0.005
                            });
                        }
                    });
                    loops.push(birdRef);
                    break;
                }

                case "birds": {
                    // cama casi inaudible (aire de mañana), los chirridos son el protagonista
                    bed("pink", "highpass", 3500, 0.5, 0, 0, 0.08);

                    const farFilter = ctx.createBiquadFilter();
                    farFilter.type = "lowpass";
                    farFilter.frequency.value = 6000;
                    farFilter.connect(masterGain);

                    // tres "voces" de pájaro con tonos base distintos
                    [2200, 3000, 2600].forEach((baseFreq, idx) => {
                        const ref = { stopped: false };
                        scheduleLoop(ctx, ref, 1200 + idx * 300, 3200 + idx * 400, () => {
                            const t0 = ctx.currentTime + 0.03;
                            const notes = 2 + Math.floor(rand(0, 3));
                            for (let i = 0; i < notes; i++) {
                                const start = t0 + i * rand(0.09, 0.16);
                                const f = baseFreq * rand(0.9, 1.15);
                                tone(ctx, farFilter, {
                                    type: "sine", freq: f, glideTo: f * rand(1.15, 1.4),
                                    start, duration: rand(0.07, 0.13), peak: rand(0.12, 0.22), attack: 0.004
                                });
                            }
                        });
                        loops.push(ref);
                    });
                    break;
                }

                case "fire": {
                    // soplido/calor del fuego: ruido grave y bajo
                    bed("brown", "lowpass", 400, 0.6, 0.6, 0.05, 0.45);

                    // chasquidos/crujidos de la madera: pops cortos y aleatorios
                    const popRef = { stopped: false };
                    scheduleLoop(ctx, popRef, 120, 420, () => {
                        const t0 = ctx.currentTime + 0.01;
                        burstNoise(ctx, masterGain, {
                            start: t0, duration: rand(0.015, 0.05),
                            filterType: "bandpass", freq: rand(900, 2800), q: rand(2, 6),
                            peak: rand(0.15, 0.4), attack: 0.002
                        });
                        // a veces un "crac" doble
                        if (Math.random() < 0.3) {
                            burstNoise(ctx, masterGain, {
                                start: t0 + rand(0.02, 0.06), duration: rand(0.01, 0.03),
                                filterType: "bandpass", freq: rand(1500, 3500), q: 4,
                                peak: rand(0.1, 0.25), attack: 0.001
                            });
                        }
                    });
                    loops.push(popRef);
                    break;
                }

                case "thunder": {
                    // viento/lluvia suave de fondo, SIN filtro angosto (evita el efecto "bajo el agua")
                    bed("pink", "bandpass", 1500, 0.5, 0.15, 0.03, 0.3);

                    const ref = { stopped: false };
                    scheduleLoop(ctx, ref, 9000, 19000, () => {
                        const t0 = ctx.currentTime + 0.05;
                        // "crac" inicial, más agudo y corto
                        burstNoise(ctx, masterGain, {
                            start: t0, duration: rand(0.15, 0.3),
                            filterType: "bandpass", freq: rand(500, 900), q: 1.2,
                            peak: rand(0.25, 0.4), attack: 0.01
                        });
                        // retumbo largo y grave después
                        burstNoise(ctx, masterGain, {
                            start: t0 + 0.12, duration: rand(1.8, 3.2),
                            filterType: "lowpass", freq: rand(90, 160), q: 0.5,
                            peak: rand(0.3, 0.5), attack: 0.08
                        });
                    });
                    loops.push(ref);
                    break;
                }

                case "night": {
                    // cama muy suave y pareja (nada de swells fuertes, para que se sienta tranquilo)
                    bed("pink", "lowpass", 900, 0.5, 0, 0, 0.18);

                    // grillos: trenes de pulsos agudos y regulares que van y vienen
                    const cricketFilter = ctx.createBiquadFilter();
                    cricketFilter.type = "bandpass";
                    cricketFilter.frequency.value = 3800;
                    cricketFilter.Q.value = 4;
                    cricketFilter.connect(masterGain);

                    const ref = { stopped: false };
                    scheduleLoop(ctx, ref, 400, 1200, () => {
                        const t0 = ctx.currentTime + 0.02;
                        const pulses = 3 + Math.floor(rand(0, 4));
                        for (let i = 0; i < pulses; i++) {
                            tone(ctx, cricketFilter, {
                                type: "square", freq: rand(3600, 4200),
                                start: t0 + i * 0.09, duration: 0.045, peak: rand(0.03, 0.07), attack: 0.003
                            });
                        }
                    });
                    loops.push(ref);
                    break;
                }

                case "white": {
                    bed("white", "allpass", 1000, 0.3, 0, 0, 0.5);
                    break;
                }

                case "brown": {
                    bed("brown", "lowpass", 900, 0.4, 0, 0, 1.0);
                    break;
                }

                case "bowl": {
                    const o = ctx.createOscillator();
                    o.type = "sine"; o.frequency.value = 220;
                    const o2 = ctx.createOscillator();
                    o2.type = "sine"; o2.frequency.value = 330;
                    const g = ctx.createGain();
                    g.gain.value = 0.1;
                    const trem = ctx.createOscillator();
                    trem.frequency.value = 0.15;
                    const tremGain = ctx.createGain();
                    tremGain.gain.value = 0.02;
                    trem.connect(tremGain); tremGain.connect(g.gain);
                    o.connect(g); o2.connect(g); g.connect(masterGain);
                    o.start(); o2.start(); trem.start();
                    nodes.push(o, o2, trem);
                    break;
                }

                case "piano": {
                    // Pad suave de fondo (muy bajo) + melodía escasa tipo "ambient piano",
                    // con un pequeño eco (delay con feedback) para que respire.
                    const delay = ctx.createDelay(1.2);
                    delay.delayTime.value = 0.38;
                    const feedback = ctx.createGain();
                    feedback.gain.value = 0.32;
                    const wet = ctx.createGain();
                    wet.gain.value = 0.35;
                    delay.connect(feedback); feedback.connect(delay);
                    delay.connect(wet); wet.connect(masterGain);

                    function pianoNote(freq, start, dur, peak) {
                        const o1 = ctx.createOscillator();
                        o1.type = "triangle";
                        o1.frequency.value = freq;
                        const o2 = ctx.createOscillator();
                        o2.type = "sine";
                        o2.frequency.value = freq * 2;
                        const g = ctx.createGain();
                        g.gain.setValueAtTime(0, start);
                        g.gain.linearRampToValueAtTime(peak, start + 0.012);
                        g.gain.exponentialRampToValueAtTime(0.0006, start + dur);
                        const g2 = ctx.createGain();
                        g2.gain.value = 0.18;
                        o2.connect(g2); g2.connect(g);
                        o1.connect(g);
                        g.connect(masterGain);
                        g.connect(delay);
                        o1.start(start); o1.stop(start + dur + 0.1);
                        o2.start(start); o2.stop(start + dur + 0.1);
                    }

                    // pad: acorde largo y muy quedito, sostenido
                    const padFreqs = [130.81, 164.81, 196.0]; // Do3-Mi3-Sol3
                    const padGain = ctx.createGain();
                    padGain.gain.value = 0.035;
                    padFreqs.forEach((f) => {
                        const o = ctx.createOscillator();
                        o.type = "sine"; o.frequency.value = f;
                        o.connect(padGain);
                        o.start();
                        nodes.push(o);
                    });
                    padGain.connect(masterGain);

                    // melodía pentatónica, escasa y lenta (estilo ambient, tipo "music disc")
                    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33]; // Do pentatónica + extensión
                    const ref = { stopped: false };
                    scheduleLoop(ctx, ref, 1600, 3200, () => {
                        const t0 = ctx.currentTime + 0.05;
                        const f = scale[Math.floor(rand(0, scale.length))];
                        pianoNote(f, t0, rand(1.8, 3.2), rand(0.08, 0.14));
                        // a veces una segunda nota corta, como un pequeño adorno
                        if (Math.random() < 0.3) {
                            const f2 = scale[Math.floor(rand(0, scale.length))];
                            pianoNote(f2, t0 + rand(0.4, 0.9), rand(1.2, 2), rand(0.05, 0.09));
                        }
                    });
                    loops.push(ref);
                    nodes.push(delay, feedback, wet, padGain);
                    break;
                }

                default: {
                    bed("pink", "lowpass", 1000, 0.5, 0, 0, 0.5);
                }
            }

            return {
                stop() {
                    loops.forEach(clearLoop);
                    nodes.forEach((n) => { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} });
                }
            };
        }

        function startFallback(id, kind, volume) {
            const ctx = ensureCtx();
            const gain = ctx.createGain();
            gain.gain.value = volume;
            gain.connect(ctx.destination);
            const sound = buildSound(ctx, kind, gain);
            players[id] = { stop: () => sound.stop(), gain };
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
            startFallback(id, s.kind, vol);
            setActive(id, true);
            updateNow();
        }

        function setVol(id, v) {
            const vol = parseFloat(v);
            const p = players[id];
            if (!p) return;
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
