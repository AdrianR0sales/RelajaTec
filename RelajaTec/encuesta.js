        function submitFeedback(e) {
            e.preventDefault();
            const recursos = Array.from(document.querySelectorAll('input[name="recurso"]:checked')).map(c => c.value);
            const data = {
                codigo: document.getElementById('codigo').value.trim(),
                recursos,
                usabilidad: document.querySelector('input[name="usabilidad"]:checked')?.value,
                utilidad: document.querySelector('input[name="utilidad"]:checked')?.value,
                recomienda: document.querySelector('input[name="recomienda"]:checked')?.value,
                gusto: document.getElementById('gusto').value.trim(),
                mejora: document.getElementById('mejora').value.trim(),
                fecha: new Date().toISOString()
            };
            const prev = JSON.parse(localStorage.getItem('relajatec_feedback') || '[]');
            prev.push(data);
            localStorage.setItem('relajatec_feedback', JSON.stringify(prev));
            document.getElementById('thanksMsg').style.display = 'block';
            document.getElementById('feedbackForm').querySelectorAll('input, textarea, button').forEach(el => {
                if (el.type !== 'button') el.disabled = true;
            });
            document.querySelector('#feedbackForm button[type="submit"]').style.display = 'none';
        }
    
