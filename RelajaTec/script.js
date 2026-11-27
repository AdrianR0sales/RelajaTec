// RelajaTEC - scripts generales
// Los módulos interactivos (respiración, meditación, música, foro) tienen su JS embebido en cada página.

document.addEventListener('DOMContentLoaded', function () {
    // Smooth scroll para anclas internas
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
});
