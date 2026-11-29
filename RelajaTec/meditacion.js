        const sessions = {
            exam: {
                title: "Antes del examen",
                duration: 180,
                steps: [
                    { t: 0, text: "Siéntate con la espalda apoyada. Puedes cerrar los ojos si te sientes cómodo." },
                    { t: 12, text: "Inhala despacio por la nariz... y exhala por la boca, soltando un poco de tensión." },
                    { t: 28, text: "Otra vez. Inhala... y al exhalar, deja caer los hombros." },
                    { t: 45, text: "El examen es solo una actividad más. Ahora mismo, solo existe esta respiración." },
                    { t: 65, text: "Nota el aire fresco al entrar, y un poco más cálido al salir." },
                    { t: 85, text: "Si aparece un pensamiento sobre la prueba, obsérvalo como una nube y regresa a la respiración." },
                    { t: 110, text: "Sientes los pies en el suelo. Estás aquí, en el presente." },
                    { t: 130, text: "Confía en lo que ya preparaste. Tu cuerpo puede estar calmado aunque la mente quiera correr." },
                    { t: 155, text: "Cuando termines, abre los ojos con calma. Llevas contigo esta pausa al examen." }
                ]
            },
            body: {
                title: "Body scan rápido",
                duration: 300,
                steps: [
                    { t: 0, text: "Cierra los ojos. Relaja la mandíbula y la lengua dentro de la boca." },
                    { t: 15, text: "Lleva la atención a la frente. Suaviza cualquier ceño fruncido." },
                    { t: 35, text: "Baja a los hombros. Déjalos caer lejos de las orejas." },
                    { t: 55, text: "Siente el pecho expandirse al inhalar y aflojarse al exhalar." },
                    { t: 80, text: "Atención al abdomen. No lo aprietes. Deja que se mueva solo." },
                    { t: 105, text: "Manos y brazos pesados, relajados sobre las piernas o la silla." },
                    { t: 130, text: "Nota la espalda contra el respaldo. Suelta un poco más de peso." },
                    { t: 160, text: "Piernas y pies. Siente el contacto con el suelo o el calzado." },
                    { t: 190, text: "Todo el cuerpo más pesado y tranquilo. Respira sin esfuerzo." },
                    { t: 230, text: "Si hay una zona todavía tensa, envíale la siguiente exhalación." },
                    { t: 265, text: "Cuando quieras, mueve dedos y abre los ojos. Has soltado tensión acumulada." }
                ]
            },
            night: {
                title: "Calma nocturna",
                duration: 360,
                steps: [
                    { t: 0, text: "Acuéstate o siéntate cómodo. Esta es tu transición al descanso." },
                    { t: 20, text: "Suelta el día de clases y tareas. Pueden esperar hasta mañana." },
                    { t: 45, text: "Inhala profundamente... y exhala dejando ir la preocupación." },
                    { t: 70, text: "Imagina que cada exhalación apaga una luz de tensión en el cuerpo." },
                    { t: 100, text: "La mente puede divagar. Está bien. Regresa a la sensación de la cama o la silla." },
                    { t: 140, text: "No hay nada que resolver ahora. Solo respirar." },
                    { t: 180, text: "Si aparece un pensamiento de la escuela, déjalo pasar como una nube nocturna." },
                    { t: 230, text: "El cuerpo sabe cómo descansar. Confía en él." },
                    { t: 280, text: "Respira cada vez más lento. Estás seguro en este momento." },
                    { t: 320, text: "Mantén los ojos cerrados. Que el sueño llegue cuando esté listo. Buenas noches." }
                ]
            },
            focus: {
                title: "Enfoque para estudiar",
                duration: 240,
                steps: [
                    { t: 0, text: "Siéntate erguido pero relajado. Este es tu espacio de concentración." },
                    { t: 15, text: "Toma tres respiraciones profundas y lentas." },
                    { t: 40, text: "Elige una intención simple: voy a estudiar con atención durante el siguiente bloque." },
                    { t: 70, text: "Nota las distracciones que aparecen, sin pelear con ellas, y suéltalas." },
                    { t: 105, text: "Siente los pies en el suelo. Estás presente en este lugar." },
                    { t: 140, text: "La mente no necesita estar perfecta. Solo necesita volver, una y otra vez, a la tarea." },
                    { t: 180, text: "Cuando termines esta guía, abre los ojos y comienza con calma tu primer pomodoro." },
                    { t: 215, text: "Llevas claridad contigo. Empieza cuando estés listo." }
                ]
            }
        };

        let current = null;
        let remaining = 0;
        let total = 0;
        let running = false;
        let intervalId = null;
        let stepIndex = 0;

        function loadSession(key) {
            if (running) resetMed();
            current = sessions[key];
            total = current.duration;
            remaining = total;
            stepIndex = 0;
            document.getElementById("sessionTitle").textContent = current.title;
            document.getElementById("medTimer").textContent = formatTime(remaining);
            setGuideText(current.steps[0].text, false);
            document.getElementById("progressFill").style.width = "0%";
            document.getElementById("medStartBtn").disabled = false;
            document.getElementById("medStartBtn").textContent = "Iniciar";
        }

        function toggleMed() {
            if (!current) return;
            if (running) {
                clearInterval(intervalId);
                running = false;
                document.getElementById("medStartBtn").textContent = "Continuar";
                pauseAmbiente();
                detenerVoz();
            } else {
                running = true;
                document.getElementById("medStartBtn").textContent = "Pausar";
                intervalId = setInterval(tick, 1000);
                reanudarAmbiente();
                // Lee en voz alta el paso actual al (re)iniciar
                setGuideText(current.steps[stepIndex].text, true);
            }
        }

        function tick() {
            remaining--;
            document.getElementById("medTimer").textContent = formatTime(Math.max(0, remaining));
            const pct = ((total - remaining) / total) * 100;
            document.getElementById("progressFill").style.width = Math.min(100, pct) + "%";

            const elapsed = total - remaining;
            while (stepIndex < current.steps.length - 1 && current.steps[stepIndex + 1].t <= elapsed) {
                stepIndex++;
                setGuideText(current.steps[stepIndex].text, true);
            }

            if (remaining <= 0) {
                clearInterval(intervalId);
                running = false;
                setGuideText("Sesión completada. Tómate un momento en silencio antes de continuar.", true);
                document.getElementById("medStartBtn").textContent = "Iniciar";
                document.getElementById("medStartBtn").disabled = true;
                pauseAmbiente();
            }
        }

        function resetMed() {
            clearInterval(intervalId);
            running = false;
            detenerVoz();
            pauseAmbiente();
            if (current) {
                remaining = total;
                stepIndex = 0;
                document.getElementById("medTimer").textContent = formatTime(remaining);
                setGuideText(current.steps[0].text, false);
                document.getElementById("progressFill").style.width = "0%";
                document.getElementById("medStartBtn").textContent = "Iniciar";
                document.getElementById("medStartBtn").disabled = false;
            }
        }

        function formatTime(s) {
            const m = Math.floor(s / 60);
            const sec = s % 60;
            return m + ":" + (sec < 10 ? "0" : "") + sec;
        }

        function setGuideText(text, hablar) {
            document.getElementById("guideText").textContent = text;
            if (hablar) hablarTexto(text);
        }

        /* ===================== Voz (Web Speech API) ===================== */
        // Usa la síntesis de voz del propio navegador: no depende de internet
        // ni de ningún servicio de pago. La calidad de la voz depende de las
        // voces que tenga instaladas el navegador/sistema operativo de quien
        // la escucha (Chrome y Edge suelen traer voces en español bastante
        // naturales; otros navegadores pueden sonar más robóticos).
        let vocesDisponibles = [];
        let vozElegida = null;

        // Nombres típicos de voces femeninas en español que traen Chrome/Edge/Safari.
        const NOMBRES_VOZ_FEMENINA = [
            "sabina", "dalia", "helena", "paulina", "mónica", "monica", "lucia", "lucía",
            "laura", "elvira", "esperanza", "female", "mujer", "mia", "google español"
        ];
        const NOMBRES_VOZ_MASCULINA = [
            "jorge", "diego", "juan", "carlos", "male", "hombre", "pablo", "raul", "raúl"
        ];

        function cargarVoces() {
            vocesDisponibles = (window.speechSynthesis ? speechSynthesis.getVoices() : [])
                .filter(v => v.lang && v.lang.toLowerCase().startsWith("es"));

            // Si ningún navegador reporta voces en español (pasa en algunos Linux/Android
            // sin paquetes de voz instalados), dejamos todas por si acaso hay alguna utilizable.
            if (vocesDisponibles.length === 0 && window.speechSynthesis) {
                vocesDisponibles = speechSynthesis.getVoices();
            }

            const select = document.getElementById("voiceSelect");
            if (!select) return;
            select.innerHTML = vocesDisponibles.map((v, i) =>
                `<option value="${i}">${v.name} (${v.lang})</option>`
            ).join("") || `<option value="">No hay voces disponibles en este navegador</option>`;

            if (vocesDisponibles.length) {
                // Intenta encontrar una voz con nombre reconociblemente femenino primero.
                let idx = vocesDisponibles.findIndex(v =>
                    NOMBRES_VOZ_FEMENINA.some(n => v.name.toLowerCase().includes(n))
                );
                if (idx === -1) {
                    // si no hay match femenino claro, evita una claramente masculina
                    idx = vocesDisponibles.findIndex(v =>
                        !NOMBRES_VOZ_MASCULINA.some(n => v.name.toLowerCase().includes(n))
                    );
                }
                if (idx === -1) idx = 0;
                select.value = idx;
                vozElegida = vocesDisponibles[idx];
            }
        }

        function onVoiceChange() {
            const select = document.getElementById("voiceSelect");
            const idx = parseInt(select.value, 10);
            vozElegida = vocesDisponibles[idx] || null;
            // Deja escuchar un ejemplo corto al cambiar de voz
            hablarTexto("Hola, así sueno yo.");
        }

        function onVozToggle() {
            if (!document.getElementById("vozActiva").checked) detenerVoz();
        }

        let audioServidor = null;

        function hablarTexto(texto) {
            if (!document.getElementById("vozActiva").checked) return;
            detenerVoz();

            // 1) Intento principal: audio generado por el servidor (voz natural,
            //    igual para cualquiera que entre al sitio).
            audioServidor = new Audio("/api/tts?text=" + encodeURIComponent(texto));
            let yaUsoRespaldo = false;
            const usarRespaldo = () => {
                if (yaUsoRespaldo) return;
                yaUsoRespaldo = true;
                hablarConVozNavegador(texto);
            };
            audioServidor.addEventListener("error", usarRespaldo);
            const p = audioServidor.play();
            if (p && p.catch) p.catch(usarRespaldo);
        }

        // 2) Respaldo: la voz que traiga instalada el navegador (puede sonar
        //    más robótica según el dispositivo; por eso existe el selector "Voz").
        function hablarConVozNavegador(texto) {
            if (!window.speechSynthesis) return;
            speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(texto);
            u.lang = (vozElegida && vozElegida.lang) || "es-MX";
            if (vozElegida) u.voice = vozElegida;
            u.rate = 0.92;   // un poco más lenta, cadencia tranquila
            u.pitch = 1.06;  // un toque más aguda, tono cálido
            u.volume = 1;
            speechSynthesis.speak(u);
        }

        function detenerVoz() {
            if (audioServidor) {
                try { audioServidor.pause(); } catch (e) {}
                audioServidor = null;
            }
            if (window.speechSynthesis) speechSynthesis.cancel();
        }

        if (window.speechSynthesis) {
            cargarVoces();
            // En Chrome la lista de voces llega async la primera vez
            speechSynthesis.onvoiceschanged = cargarVoces;
        }

        /* ===================== Sonido de fondo relajante ===================== */
        // Un pad suave + una cama de ruido muy tenue, generado con Web Audio API
        // (sin archivos externos), igual que los sonidos de la sección "Sonidos y ambiente".
        let actx = null;
        let ambienteNodos = null;
        let ambienteGain = null;

        function ensureActx() {
            if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
            if (actx.state === "suspended") actx.resume();
            return actx;
        }

        function crearAmbiente() {
            const ctx = ensureActx();
            const master = ctx.createGain();
            master.gain.value = parseFloat(document.getElementById("volSonido").value);
            master.connect(ctx.destination);

            // cama de ruido rosa muy filtrada, casi un "aire" de fondo
            const len = ctx.sampleRate * 4;
            const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0;
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.25;
            }
            const src = ctx.createBufferSource();
            src.buffer = buffer;
            src.loop = true;
            const filt = ctx.createBiquadFilter();
            filt.type = "lowpass";
            filt.frequency.value = 650;
            const noiseGain = ctx.createGain();
            noiseGain.gain.value = 0.3;
            src.connect(filt); filt.connect(noiseGain); noiseGain.connect(master);
            src.start();

            // pad armónico suave y muy quieto (acorde largo, como un "colchón")
            const padGain = ctx.createGain();
            padGain.gain.value = 0.05;
            const padFreqs = [196.0, 246.94, 293.66]; // Sol3 - Si3 - Re4
            const oscs = padFreqs.map((f) => {
                const o = ctx.createOscillator();
                o.type = "sine";
                o.frequency.value = f;
                o.connect(padGain);
                o.start();
                return o;
            });
            padGain.connect(master);

            // respiración lenta del volumen, como una ola muy suave
            const lfo = ctx.createOscillator();
            lfo.frequency.value = 0.08;
            const lfoGain = ctx.createGain();
            lfoGain.gain.value = 0.015;
            lfo.connect(lfoGain);
            lfoGain.connect(padGain.gain);
            lfo.start();

            ambienteGain = master;
            ambienteNodos = [src, ...oscs, lfo];
        }

        function reanudarAmbiente() {
            if (!document.getElementById("sonidoActivo").checked) return;
            if (!ambienteNodos) crearAmbiente();
            else if (ambienteGain) ambienteGain.gain.value = parseFloat(document.getElementById("volSonido").value);
        }

        function pauseAmbiente() {
            if (ambienteNodos) {
                ambienteNodos.forEach(n => { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} });
                ambienteNodos = null;
                ambienteGain = null;
            }
        }

        function onSonidoToggle() {
            if (document.getElementById("sonidoActivo").checked) {
                if (running) reanudarAmbiente();
            } else {
                pauseAmbiente();
            }
        }

        function onVolSonido(v) {
            if (ambienteGain) ambienteGain.gain.value = parseFloat(v);
        }
    
