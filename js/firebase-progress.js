// ============================================
// FIREBASE - Configuración del curso
// ============================================
const firebaseConfig = {
  apiKey: "AIzaSyAkXBnK0yPja5gBlLdORhhteX2GdUhl4Qo",
  authDomain: "cruzroja-telecom.firebaseapp.com",
  projectId: "cruzroja-telecom",
  storageBucket: "cruzroja-telecom.firebasestorage.app",
  messagingSenderId: "945652084154",
  appId: "1:945652084154:web:860340d29f1d810ebd0183"
};

let db = null;
let firestoreModulo = null;

// ============================================
// Inicializar Firebase (carga dinámica)
// ============================================
async function inicializarFirebase() {
    if (db) return db;
    try {
        const { initializeApp } = await import("https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js");
        const firestore = await import("https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js");
        const app = initializeApp(firebaseConfig);
        db = firestore.getFirestore(app);
        firestoreModulo = firestore;
        return db;
    } catch (error) {
        console.error('Error al inicializar Firebase:', error);
        return null;
    }
}

// ============================================
// Obtener / guardar documento del estudiante (solo número)
// ============================================
function obtenerDocumento() {
    return localStorage.getItem('numeroDocumento') || null;
}

function guardarDocumento(numero) {
    localStorage.setItem('numeroDocumento', numero.trim());
}

// ============================================
// Guardar progreso de un módulo aprobado
// ============================================
async function guardarProgresoModulo(numeroModulo) {
    const documento = obtenerDocumento();
    if (!documento) {
        console.warn('No hay documento registrado. No se guardará el progreso.');
        return false;
    }
    try {
        const database = await inicializarFirebase();
        if (!database) return false;

        const ref = firestoreModulo.doc(database, 'estudiantes', documento);
        const datos = {};
        datos['modulo' + numeroModulo] = true;
        datos['fechaModulo' + numeroModulo] = new Date().toISOString();
        datos['ultimaActualizacion'] = new Date().toISOString();

        await firestoreModulo.setDoc(ref, datos, { merge: true });
        console.log('✅ Progreso guardado: Módulo ' + numeroModulo);
        return true;
    } catch (error) {
        console.error('❌ Error al guardar progreso:', error);
        return false;
    }
}

// ============================================
// Leer progreso del estudiante
// ============================================
async function leerProgreso() {
    const documento = obtenerDocumento();
    if (!documento) return null;
    try {
        const database = await inicializarFirebase();
        if (!database) return null;

        const ref = firestoreModulo.doc(database, 'estudiantes', documento);
        const snapshot = await firestoreModulo.getDoc(ref);
        return snapshot.exists() ? snapshot.data() : {};
    } catch (error) {
        console.error('❌ Error al leer progreso:', error);
        return null;
    }
}

// ============================================
// Contar módulos completados (de 6)
// ============================================
function contarModulosCompletados(datos) {
    if (!datos) return 0;
    let total = 0;
    for (let i = 1; i <= 6; i++) {
        if (datos['modulo' + i] === true) total++;
    }
    return total;
}

// ============================================
// NUEVO: Verificar acceso secuencial a módulos
// ============================================
async function verificarAccesoModulo(numeroModulo) {
    const documento = obtenerDocumento();

    // 1. Si no está identificado, lo devuelve al index con aviso
    if (!documento) {
        alert('⚠️ Debes identificarte primero con tu número de documento para acceder a los módulos.');
        window.location.href = '../index.html';
        return false;
    }

    // 2. Si es el módulo 1, siempre se permite (una vez identificado)
    if (numeroModulo === 1) {
        return true;
    }

    // 3. Para módulos 2 al 6, verificar que el módulo 1 esté completado
    //    (Si deseas bloqueo estricto 1->2->3->4->5->6, cambia esta condición)
    const datos = await leerProgreso();

    if (!datos || datos['modulo1'] !== true) {
        alert('🔒 Este módulo está bloqueado. Primero debes completar y aprobar el Módulo 1 (La Comunicación Humana).');
        window.location.href = '../index.html';
        return false;
    }

    return true;
}

// ============================================
// NUEVO: Verificar acceso a evaluaciones
// ============================================
async function verificarAccesoEvaluacion(numeroModulo) {
    const documento = obtenerDocumento();

    if (!documento) {
        alert('⚠️ Debes identificarte primero con tu número de documento.');
        window.location.href = '../index.html';
        return false;
    }

    // Si es evaluación del módulo 1, permitir si está identificado
    if (numeroModulo === 1) {
        return true;
    }

    // Para evaluaciones de módulos 2 al 6, exigir que el módulo anterior esté aprobado
    const datos = await leerProgreso();
    const moduloAnterior = numeroModulo - 1;

    if (!datos || datos['modulo' + moduloAnterior] !== true) {
        alert('🔒 Debes completar y aprobar primero el Módulo ' + moduloAnterior + ' antes de presentar esta evaluación.');
        window.location.href = '../index.html';
        return false;
    }

    return true;
}

// ============================================
// NUEVO: Verificar acceso al certificado
// ============================================
async function verificarAccesoCertificado() {
    const documento = obtenerDocumento();

    if (!documento) {
        alert('⚠️ Debes identificarte primero con tu número de documento.');
        window.location.href = '../index.html';
        return false;
    }

    const datos = await leerProgreso();
    const completados = contarModulosCompletados(datos);

    if (completados < 6) {
        alert('🔒 El certificado solo se desbloquea cuando hayas completado y aprobado los 6 módulos. Llevas ' + completados + ' de 6.');
        window.location.href = '../index.html';
        return false;
    }

    return true;
}
