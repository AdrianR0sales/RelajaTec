        // Siempre mismo origen: el backend sirve la página y la API juntos.
        const API = "";
        async function cargar() {
            const msg = document.getElementById("msg");
            msg.textContent = "";
            try {
                const res = await fetch(API + "/api/sisco");
                const data = await res.json();
                if (!data.ok) throw new Error(data.error || "Error");
                const s = data.resumen;
                document.getElementById("stats").innerHTML = `
                    <div class="stat"><div class="n">${s.total}</div>Total</div>
                    <div class="stat"><div class="n">${s.pre}</div>Pre-test</div>
                    <div class="stat"><div class="n">${s.post}</div>Post-test</div>
                    <div class="stat"><div class="n">${s.conFiltroNo}</div>Filtro No</div>
                `;
                const rows = (data.records || []).slice().reverse().map(r => `
                    <tr>
                        <td>${new Date(r.fecha).toLocaleString("es-MX")}</td>
                        <td>${r.codigo}</td>
                        <td>${r.momento}</td>
                        <td>${r.filtro}</td>
                        <td>${r.intensidad ?? "—"}</td>
                        <td>${r.pctGlobal != null ? r.pctGlobal + "%" : "—"}</td>
                        <td>${r.nivel || "—"}</td>
                    </tr>
                `).join("") || "<tr><td colspan='7'>Sin registros aún</td></tr>";
                document.getElementById("tbody").innerHTML = rows;
            } catch (e) {
                msg.textContent = "No se pudo conectar al servidor. Ejecuta: cd server && npm start";
                document.getElementById("tbody").innerHTML = "<tr><td colspan='7'>—</td></tr>";
            }
        }
        cargar();
    
