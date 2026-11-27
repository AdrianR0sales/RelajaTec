# RelajaTEC – Plataforma de bienestar estudiantil

Proyecto: Plataforma interactiva para disminuir el estrés académico  
Instituto Tecnológico de Matamoros · Ingeniería en Sistemas Computacionales

## Contenido

| Archivo | Descripción |
|---------|-------------|
| index.html | Portada, recursos, Spotify |
| style.css | Diseño calmado (beige, botones redondeados) |
| respiracion.html | Ejercicios 4-4-4-4, 4-7-8, calma rápida |
| meditacion.html | 4 meditaciones guiadas con temporizador |
| musica.html | Sonidos ambientales (Web Audio) |
| foro.html | Foro anónimo (localStorage) |
| articulos.html | Consejos prácticos |
| ayuda.html | Recursos de ayuda profesional |
| encuesta.html | Feedback de usabilidad |
| sisco.html | Inventario SISCO completo (31 ítems) |
| admin-sisco.html | Panel de resultados (requiere servidor) |
| server/ | Backend Node.js para guardar SISCO |

## Uso rápido (solo frontend)

1. Abre `index.html` en el navegador, o:
```bash
npx serve .
```

## Backend SISCO (opcional)

```bash
cd server
npm install
npm start
```
Abre http://localhost:3000

## Spotify

En la portada hay playlists embebidas y un campo para pegar el enlace de tu playlist de Spotify.

## Autores

Abel Gil Zamora · Nataly Gonzales Lacio · Adrián Rosales Servín  
Asesor: M.C. Alvaro Abraham Colunga Rodríguez
