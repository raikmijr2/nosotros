# Nosotros

App de pareja para el móvil (PWA) con cuentas reales y sincronización entre los dos teléfonos.

- **Pregunta del día:** la respuesta de tu pareja se desbloquea cuando respondes tú (lo comprueba el servidor, no solo la app).
- **Ánimo y notas:** cómo estáis hoy y mensajes cortos para el otro.
- **Juegos:** «Esto o aquello» y «¿Cuánto conoces a tu pareja?».
- **Planes:** ideas para citas y una lista de planes compartida.
- Contador de días de relación y cuenta atrás para el aniversario.

## Cómo funciona

- Web estática alojada en GitHub Pages.
- Cuentas y base de datos en Firebase (Authentication con email y contraseña, y Cloud Firestore en Madrid).
- La seguridad está en [`firestore.rules`](firestore.rules): cada persona solo puede leer y escribir lo de su pareja. Si cambias las reglas aquí, publícalas también en la consola de Firebase.
- `firebase-config.js` lleva la configuración pública del proyecto. No es secreta.

## Empezar a usarla

1. Cada uno abre la web en Safari y la instala con Compartir → «Añadir a pantalla de inicio».
2. Cada uno crea su cuenta.
3. Uno toca «Crear código» y el otro lo escribe en «Tengo un código».

## Widget para el iPhone

Con la app gratuita Scriptable: instrucciones en [`widget.html`](widget.html) y código en [`widget/nosotros-widget.js`](widget/nosotros-widget.js). Lee los datos con la API REST de Firebase usando la sesión de la propia persona, así que se aplican las mismas reglas de seguridad.

## Probar en el ordenador

```
node serve.js
```

Y abre http://localhost:8770
