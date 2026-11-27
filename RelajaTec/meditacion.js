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
            document.getElementById("guideText").textContent = current.steps[0].text;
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
            } else {
                running = true;
                document.getElementById("medStartBtn").textContent = "Pausar";
                intervalId = setInterval(tick, 1000);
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
                document.getElementById("guideText").textContent = current.steps[stepIndex].text;
            }

            if (remaining <= 0) {
                clearInterval(intervalId);
                running = false;
                document.getElementById("guideText").textContent = "Sesión completada. Tómate un momento en silencio antes de continuar.";
                document.getElementById("medStartBtn").textContent = "Iniciar";
                document.getElementById("medStartBtn").disabled = true;
            }
        }

        function resetMed() {
            clearInterval(intervalId);
            running = false;
            if (current) {
                remaining = total;
                stepIndex = 0;
                document.getElementById("medTimer").textContent = formatTime(remaining);
                document.getElementById("guideText").textContent = current.steps[0].text;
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
    
