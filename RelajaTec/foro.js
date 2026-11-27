        // Siempre mismo origen: el backend sirve la página y la API juntos.
        const API_BASE = "";
        const LOCAL_KEY = "relajatec_foro_posts";

        // Filtro local de respaldo 
        const GROSERIAS = [
            "puto","puta","putos","putas","pendejo","pendeja","pendejos","pendejas",
            "cabron","cabrón","cabrona","mierda","chingar","chingada","chingado","verga",
            "pinche","culero","culera","hijo de puta","hija de puta","hdp","no mames","nmms",
            "joto","maricón","maricon","coño","carajo","perra","zorra","mamón","mamon","polla",
            "polla","coger","cogida","cogido","cojones","prostituta","estupida","estupido",
            "sexo","pito","pene","negro","negra","hittler","nazi","sex"
        ];

        function censurarLocal(texto) {
            let limpio = String(texto || "");
            let hit = false;
            const lista = [...GROSERIAS].sort((a, b) => b.length - a.length);
            for (const p of lista) {
                const base = p.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                const pattern = base.split("").map(c => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\W_]*");
                const re = new RegExp(pattern, "gi");
                limpio = limpio.replace(re, (m) => {
                    hit = true;
                    return m.length <= 2 ? "*".repeat(m.length) : m[0] + "*".repeat(m.length - 2) + m[m.length - 1];
                });
            }
            return { limpio, censurado: hit };
        }

        function escapeHtml(str) {
            const d = document.createElement("div");
            d.textContent = str;
            return d.innerHTML;
        }

        function formatDate(d) {
            try {
                return new Date(d).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
            } catch {
                return d;
            }
        }

        function renderPosts(posts) {
            const list = document.getElementById("postsList");
            if (!posts || !posts.length) {
                list.innerHTML = '<div class="empty">Aún no hay mensajes. Sé el primero en compartir.</div>';
                return;
            }
            list.innerHTML = posts.map(p => `
                <div class="post">
                    <div class="post-meta">
                        <span><strong>${escapeHtml(p.alias || "Anónimo")}</strong>
                        ${p.censurado ? '<span class="badge-censura">lenguaje filtrado</span>' : ""}</span>
                        <span>${escapeHtml(formatDate(p.date || p.fecha))}</span>
                    </div>
                    <div class="post-body">${escapeHtml(p.text || p.textoPublico || "")}</div>
                </div>
            `).join("");
        }

        function loadLocal() {
            try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"); }
            catch { return []; }
        }

        function saveLocal(posts) {
            localStorage.setItem(LOCAL_KEY, JSON.stringify(posts));
        }

        async function loadPosts() {
            try {
                const res = await fetch(API_BASE + "/api/foro");
                const data = await res.json();
                if (data.ok) {
                    renderPosts(data.posts);
                    return;
                }
            } catch (_) {}
            let posts = loadLocal();
            if (!posts.length) {
                posts = [
                    { id: 1, alias: "Estudiante 7mo", text: "Esta semana tengo tres entregas y un parcial. ¿A alguien más le cuesta dormir?", date: new Date().toISOString() },
                    { id: 2, alias: "Anónimo", text: "Me ha ayudado el Pomodoro y la respiración 4-7-8 de esta página. Ánimo.", date: new Date().toISOString() }
                ];
                saveLocal(posts);
            }
            renderPosts(posts);
        }

        function setStatus(on, text) {
            document.getElementById("statusDot").className = "status-dot" + (on ? " on" : "");
            document.getElementById("statusText").textContent = text;
        }

        async function publishPost() {
            const rawText = document.getElementById("postText").value.trim();
            const rawAlias = document.getElementById("alias").value.trim() || "Anónimo";
            if (!rawText) {
                alert("Escribe algo antes de publicar.");
                return;
            }
            if (rawText.length > 1000) {
                alert("Máximo 1000 caracteres.");
                return;
            }

            const aviso = document.getElementById("avisoCensura");
            aviso.style.display = "none";

            try {
                const res = await fetch(API_BASE + "/api/foro", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ alias: rawAlias, text: rawText })
                });
                const data = await res.json();
                if (data.ok) {
                    if (data.aviso) {
                        aviso.textContent = data.aviso;
                        aviso.style.display = "block";
                    }
                    document.getElementById("postText").value = "";
                    await loadPosts();
                    return;
                }
                alert(data.error || "No se pudo publicar");
            } catch (_) {
                const cText = censurarLocal(rawText);
                const cAlias = censurarLocal(rawAlias);
                const posts = loadLocal();
                posts.unshift({
                    id: Date.now(),
                    alias: cAlias.limpio,
                    text: cText.limpio,
                    censurado: cText.censurado || cAlias.censurado,
                    date: new Date().toISOString()
                });
                if (posts.length > 50) posts.length = 50;
                saveLocal(posts);
                if (cText.censurado || cAlias.censurado) {
                    aviso.textContent = "Algunas palabras se ocultaron para cuidar el espacio de apoyo.";
                    aviso.style.display = "block";
                }
                document.getElementById("postText").value = "";
                renderPosts(posts);
            }
        }

        loadPosts();
    
