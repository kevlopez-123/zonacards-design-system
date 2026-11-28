# Publicación y mudanza a Plaza Points

Recomendación para cerrar las acciones 14 y la mudanza del diagnóstico (`docs/diagnostico-design-system-ops.md`). **Nada de esto está ejecutado**: cada paso que publica, mueve o reescribe algo lo corre una persona, con las cuentas y permisos de la organización. El comando de cada paso de publicación sale de `node scripts/release.mjs plan` (que no ejecuta nada).

## Decisiones recomendadas

| Decisión | Recomendación | Por qué |
|---|---|---|
| Dónde se publican los paquetes | **Registros privados de la organización** (GitHub Packages para npm y Maven), no npm público ni Maven Central | El repositorio trae logos de terceros (medios de pago, Google/Apple/Microsoft) y reglas internas; un registro privado permite controlar quién lo usa y medir la adopción. Se puede abrir después sin rehacer nada |
| Alcance de npm | `@zonacards/tokens` y `@zonacards/ui`, en ese orden | `ui` depende de `tokens` |
| Android | `com.zonacards:zonacards-tokens` y `zonacards-compose` en el Maven de la organización | Ya tiene `publishReleasePublicationToMavenRepository` (usa `ZC_MAVEN_URL`, `ZC_MAVEN_USER`, `ZC_MAVEN_PASSWORD`) |
| iOS | Repositorio espejo con la subcarpeta `projects/zonacards-native/ios` en su raíz, y etiqueta `2.0.0` | Swift Package Manager exige el paquete en la raíz de un repositorio |
| Versión | Una sola (`2.0.0` hoy), igual en tokens, ui, Maven y la etiqueta de iOS | `node scripts/release.mjs check` ya comprueba que coincidan |
| Visibilidad del repositorio | **Privado antes de mudarlo** | Hoy es público y sus commits muestran el correo del autor |

## Antes de publicar (lo hace una persona)

1. `node scripts/release.mjs check` (versiones iguales) y `node scripts/release.mjs pack --android` (corre `verify` y arma los paquetes en `dist/release/`).
2. Revisar los dos `CHANGELOG` y las notas de la versión.
3. Crear la cuenta o token de cada registro (npm, Maven, repositorio espejo de iOS) con permiso de escritura; no se guardan en el repositorio.
4. `git tag v2.0.0` y subirla.
5. Publicar en el orden de `release.mjs plan` (npm, Android, iOS).
6. Probar la instalación desde un proyecto vacío de cada plataforma antes de avisar al equipo.

## Adopción medible

- Registro: descargas por versión de cada paquete (GitHub Packages las muestra).
- Una app consumidora se mide por: versión instalada, y número de infracciones de `zc-check` en su código (`node scripts/zc-check.mjs` sobre su carpeta de pantallas).
- Revisión trimestral: qué componentes se piden y no existen (lista de «componentes que faltan»), y qué componentes no usa nadie (candidatos a retirar).

## Mudanza del repositorio a Plaza Points

1. Pasar el repositorio a **privado** (Settings › General › Danger Zone).
2. Confirmar quién será administrador en la organización y qué equipo tendrá escritura.
3. Transferir el repositorio (Settings › General › Transfer). GitHub deja una redirección de la dirección antigua.
4. En la organización: volver a poner las reglas de la rama `main` (CI obligatoria: Web, Nativo Android, Nativo iOS) y los secretos de publicación (`ZC_MAVEN_*` y el token del registro), que no se transfieren.
5. Actualizar las direcciones del repositorio en los `package.json` (`repository`, `homepage`, `bugs`) y en los README y llms.
6. Lanzar los tres workflows una vez para comprobar que corren en la organización (los runners de macOS pueden tener otra cuota).

### Correo en los commits

Los commits ya hechos llevan el correo personal del autor en el historial. Con el repositorio privado deja de ser visible para terceros. Si hay que quitarlo igual:

- **Opción simple:** dejarlo; desde ahora configurar `git config user.email` con el correo de la organización.
- **Opción completa:** reescribir el historial con `git filter-repo --mailmap` y volver a subirlo. Cambia todos los hashes, obliga a todas las personas que clonaron a volver a clonar y rompe los enlaces a commits. No se hace sin acordarlo con el equipo.

## Flutter

Solo si un equipo lo adopta. Se empezaría por tokens y dominio generados desde la misma fuente (`@zonacards/tokens`), igual que Android e iOS, y los componentes después.
