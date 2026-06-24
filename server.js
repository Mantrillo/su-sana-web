const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();

// --- CONFIGURACIÓN DE ACCESO Y PUERTO ---
// Puedes cambiar el puerto y las credenciales aquí si lo deseas
const PORT = 8080; 
const USERNAME = 'susy';
const PASSWORD = '1923';
const COOKIE_NAME = 'susana_session';
const COOKIE_VALUE = 'susy-active-session-1923';

// Middleware de análisis
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Helper para verificar autenticación
const isAuthenticated = (req) => {
  return req.cookies[COOKIE_NAME] === COOKIE_VALUE;
};

// Middleware de Seguridad: Proteger rutas
app.use((req, res, next) => {
  // Recursos públicos necesarios para mostrar la pantalla de inicio de sesión
  const publicPaths = [
    '/login', 
    '/styles.css', 
    '/assets/logo.svg',
    '/manifest.json' // Permite registrar manifest si se requiere instalar antes de logear
  ];

  // Si es un recurso público o está en la carpeta de logos, dejar pasar
  if (publicPaths.includes(req.path) || req.path.startsWith('/assets/')) {
    return next();
  }

  // Si está autenticado, dejar pasar
  if (isAuthenticated(req)) {
    return next();
  }

  // De lo contrario, redirigir al login
  res.redirect('/login');
});

// --- RUTAS DE ACCESO ---

// GET /login - Servir la pantalla de acceso
app.get('/login', (req, res) => {
  // Si ya está autenticado, mandarlo al inicio
  if (isAuthenticated(req)) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, 'login.html'));
});

// POST /login - Verificar usuario y contraseña
app.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (username === USERNAME && password === PASSWORD) {
    // Sesión válida por 30 días para que su madre no tenga que logearse a cada rato
    res.cookie(COOKIE_NAME, COOKIE_VALUE, {
      httpOnly: true,
      secure: false, // Cambiar a true si usas HTTPS con certificado SSL en DuckDNS
      maxAge: 1000 * 60 * 60 * 24 * 30 // 30 días
    });
    return res.redirect('/');
  } else {
    // Redirigir con mensaje de error codificado
    const errorMsg = encodeURIComponent('Usuario o contraseña incorrectos');
    return res.redirect(`/login?error=${errorMsg}`);
  }
});

// GET /logout - Cerrar sesión
app.get('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.redirect('/login');
});

// --- SERVIR LA APLICACIÓN ---

// Redirigir la raíz / a la aplicación index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Servidor de archivos estáticos (solo accesible si pasa el middleware de seguridad)
app.use(express.static(__dirname));

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
  console.log('=============================================');
  console.log(`   SÚ SANA - Servidor de Costura Iniciado   `);
  console.log(`   Acceso local: http://localhost:${PORT}      `);
  console.log(`   Puerto configurado: ${PORT}              `);
  console.log(`   Credenciales: ${USERNAME} / ${PASSWORD}  `);
  console.log('=============================================');
});
