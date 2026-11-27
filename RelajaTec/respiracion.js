        const techniques = {
            box:  { name: 'Caja', phases: [
                { label: 'Inhala',  duration: 4, class: 'inhale' },
                { label: 'Mantén',  duration: 4, class: 'hold' },
                { label: 'Exhala',  duration: 4, class: 'exhale' },
                { label: 'Mantén',  duration: 4, class: 'hold' }
            ]},
            '478': { name: '4-7-8', phases: [
                { label: 'Inhala',  duration: 4, class: 'inhale' },
                { label: 'Mantén',  duration: 7, class: 'hold' },
                { label: 'Exhala',  duration: 8, class: 'exhale' }
            ]},
            calm: { name: 'Calma', phases: [
                { label: 'Inhala',  duration: 4, class: 'inhale' },
                { label: 'Exhala',  duration: 6, class: 'exhale' }
            ]}
        };

        let currentTech = 'box';
        let running = false;
        let phaseIndex = 0;
        let remaining = 0;
        let intervalId = null;
        let cycleCount = 0;

        function selectTech(tech) {
            if (running) return;
            currentTech = tech;
            document.querySelectorAll('.tech-card').forEach(c => c.classList.remove('active'));
            document.querySelector(`[data-tech="${tech}"]`).classList.add('active');
            document.getElementById('phaseLabel').textContent = 'Técnica: ' + techniques[tech].name;
            document.getElementById('circleText').textContent = 'Inicia';
            document.getElementById('timerDisplay').textContent = '--';
        }

        function toggleBreath() {
            if (running) {
                stopBreath();
            } else {
                startBreath();
            }
        }

        function startBreath() {
            running = true;
            phaseIndex = 0;
            cycleCount = 0;
            document.getElementById('startBtn').textContent = 'Detener';
            document.getElementById('resetBtn').style.display = 'inline-block';
            runPhase();
        }

        function stopBreath() {
            running = false;
            clearInterval(intervalId);
            document.getElementById('startBtn').textContent = 'Iniciar ejercicio';
            document.getElementById('phaseLabel').textContent = 'Pausado · Ciclos completados: ' + cycleCount;
            document.getElementById('breathCircle').className = 'circle-wrap';
            document.getElementById('circleText').textContent = 'Pausa';
        }

        function resetBreath() {
            stopBreath();
            document.getElementById('phaseLabel').textContent = 'Listo cuando tú lo estés';
            document.getElementById('circleText').textContent = 'Inicia';
            document.getElementById('timerDisplay').textContent = '--';
            document.getElementById('resetBtn').style.display = 'none';
            cycleCount = 0;
        }

        function runPhase() {
            if (!running) return;
            const phases = techniques[currentTech].phases;
            const phase = phases[phaseIndex];
            remaining = phase.duration;

            const circle = document.getElementById('breathCircle');
            circle.className = 'circle-wrap ' + phase.class;
            document.getElementById('phaseLabel').textContent = phase.label;
            document.getElementById('circleText').textContent = phase.label;
            document.getElementById('timerDisplay').textContent = remaining;

            intervalId = setInterval(() => {
                remaining--;
                document.getElementById('timerDisplay').textContent = remaining > 0 ? remaining : 0;
                if (remaining <= 0) {
                    clearInterval(intervalId);
                    phaseIndex = (phaseIndex + 1) % phases.length;
                    if (phaseIndex === 0) cycleCount++;
                    runPhase();
                }
            }, 1000);
        }
    
