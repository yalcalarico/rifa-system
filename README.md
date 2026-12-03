# Entre todos · Rifas solidarias

[Ver la página](https://yalcalarico.github.io/rifa-system/) · [Repositorio](https://github.com/yalcalarico/rifa-system)

MVP estático para **GitHub Pages**: React + TypeScript + Vite, con Firebase Authentication y Firestore. No requiere servidor. Incluye modo demo local, tablero público, administración, confirmaciones atómicas, liberaciones con motivo, participantes, exportación CSV, historial y creación/cierre de múltiples rifas.

## Probar en tu Mac

Requisitos: Node 22 y pnpm 10.

```sh
pnpm install
pnpm dev
```

Sin variables Firebase arranca en modo **demostración**, con datos ficticios en localStorage. El botón Administrar permite entrar como equipo demo. No comparte datos entre personas ni reemplaza Firebase. Incluye 150 números del 000 al 149; la selección del rango real debe confirmarse antes de abrir ventas.

## Conectar tu Firebase

1. Confirmar que la base es **Cloud Firestore Standard**. Si usás Realtime Database, adaptar el acceso antes de conectar; este proyecto no la utiliza.
2. Registrar una aplicación web en Firebase. Habilitar Google en Authentication y agregar `localhost` y `yalcalarico.github.io` en dominios autorizados.
3. Copiar `.env.example` a `.env.local` y completar las cuatro variables con la configuración pública de la aplicación web. No incluir cuentas de servicio ni credenciales privadas.
4. Revisar e incorporar `firestore.rules` a tus reglas existentes. Los datos de esta app viven exclusivamente bajo `rifaV1/data`; las reglas entregadas deniegan cualquier otra ruta. **No reemplazar a ciegas las reglas de un proyecto compartido.** Fusionar con las actuales y probar antes de desplegar.
5. Ingresar con Google. Si no está habilitada la cuenta, la pantalla muestra su UID. Desde la consola, crear el documento `rifaV1/data/admins/UID` con `enabled: true` (booleano). Repetir para cada administrador. Cerrar sesión e ingresar otra vez. La aplicación no permite autoasignarse permisos.
6. Crear una rifa desde Administración. El título, causa, premios, rango, precio, fecha, alias, contacto y reglas se cargan en el formulario. El rango/precio y metadatos publicados quedan fijos en este MVP; se puede cerrar y reabrir. Las correcciones de metadatos requieren una operación revisada en la consola.

Firebase se carga desde el CDN oficial `www.gstatic.com/firebasejs/12.6.0/` solo al configurar la conexión; es necesario permitir acceso a gstatic y a los servicios Firebase. No hay claves privadas en el frontend. Un fallo de conexión nunca activa la demo como alternativa silenciosa.

## Publicar en GitHub Pages

1. Subir **el contenido de esta carpeta** a la raíz de un repositorio GitHub en rama `main`.
2. En Settings → Pages → Build and deployment, seleccionar **GitHub Actions**.
3. Para usar Firebase, crear estas **Repository variables** en Settings → Secrets and variables → Actions → Variables:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_APP_ID`
4. Hacer push o ejecutar el workflow `Deploy GitHub Pages` manualmente.
5. Abrir `https://yalcalarico.github.io/rifa-system/`.

El workflow instala, prueba, compila y despliega `dist`. Con variables vacías publica la demo: no usarla para registrar ventas reales. Con variables parciales muestra error y bloquea la operación.

Los assets usan `base: './'`; las rutas se representan como `#/r/ID` y `#/admin/ID`. Soporta repositorios con subruta y recarga de enlaces directos sin servidor de rewrites. El workflow de Pages **no despliega las reglas de Firebase**: se gestionan por separado después de revisarlas.

GitHub Pages restringe sitios orientados principalmente a transacciones comerciales. La compatibilidad técnica no confirma admisión de una rifa paga: revisar https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits antes de operarla. El build es portable a otro hosting estático sin reescribir la app.

## Uso y protección de datos

- El visitante consulta; solo cuentas habilitadas asignan números. Los datos personales y el historial tienen reglas privadas.
- Confirmar únicamente después de verificar el ingreso. La app no verifica transferencias ni comprobantes en este MVP.
- Seleccionar de 1 a 3 números del mismo estado. Al confirmar, se registra participante, contacto y referencia. Se exige motivo para liberar.
- Cada operación usa una transacción con revisión de versión, estado y rifa abierta. Número, registro privado y evento se escriben juntos. El tope de 3 mantiene acotadas las lecturas de las reglas.
- No se permiten escrituras sin conexión ni mensajes de éxito anticipados. No se habilita persistencia offline de Firestore; Google Auth usa sesión del navegador.
- Los eventos no se pueden editar o borrar desde la app. El propietario del proyecto Firebase conserva sus privilegios de infraestructura.
- El CSV es privado; se escapan fórmulas y caracteres especiales. No se publica ni se sincroniza en Git.
- La creación de rifas admite hasta 300 números y 10 premios. Cada número ocupa un documento. Escuchar una grilla implica lecturas según el consumo real de Firestore.
- Las ilustraciones de electrodomésticos son genéricas. Reemplazarlas por fotos verificadas antes de presentar premios de otra rifa.

## Verificaciones

```sh
pnpm test
pnpm build
# Requiere Java 21+, acceso a paquetes y descarga del emulador:
pnpm test:rules
```

Pruebas de dominio: rango inclusivo, precios inválidos, números ocupados, lotes, liberaciones sin motivo y exportación CSV. Las pruebas del emulador cubren permisos, autoalta de privilegios, escritura atómica, concurrencia, cierre e historial. Ejecutarlas antes de habilitar ventas reales.

El workflow ejecuta las pruebas de dominio y las reglas de Firestore en un emulador aislado con Java 21 antes de compilar y desplegar. Las dependencias quedan fijadas en `pnpm-lock.yaml` y CI instala con `--frozen-lockfile`. El emulador usa exclusivamente el proyecto ficticio `demo-rifa`; no necesita credenciales ni accede a una base real. La conexión a tu proyecto Firebase se valida por separado al configurar las variables y las cuentas autorizadas.

## Próximas etapas

1. Retenciones temporales y comprobantes privados mediante Cloud Functions + Storage. El reloj del servidor determina vencimientos; una orden en revisión sigue ocupando sus números.
2. Checkout Pro y webhook de Mercado Pago, sujeto a admisión del caso concreto. Los tokens quedan en backend; validar firma, consultar pago, verificar importe/cuenta/moneda y procesar idempotentemente. La URL de retorno no confirma el pago.
3. Manejar pagos tardíos, conciliación y reembolsos sin quitar números a otra orden.

Firestore por sí solo no recibe webhooks y GitHub Pages no ejecuta backend. Estas etapas no están activadas en el MVP.
