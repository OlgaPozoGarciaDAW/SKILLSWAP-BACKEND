// Archivo: server.js
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise'); 

const app = express();
app.use(cors());
app.use(express.json());

const dbConfig = {
    host: 'localhost',
    user: 'root',      
    password: '',      
    database: 'skillswap', 
    port: 3307 
};

// ==========================================
// ENDPOINTS DE USUARIOS (LOGIN Y REGISTRO)
// ==========================================

app.post('/api/auth/register', async (req, res) => {
    const { nombre, email, password } = req.body;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [users] = await connection.execute('SELECT * FROM usuarios WHERE email = ?', [email]);
        if (users.length > 0) {
            await connection.end();
            return res.status(400).json({ error: 'El email ya está registrado' });
        }
        
        // Por defecto, los nuevos usuarios son 'CLIENT'
        await connection.execute('INSERT INTO usuarios (nombre, email, contraseña, rol) VALUES (?, ?, ?, ?)', [nombre, email, password, 'CLIENT']);
        await connection.end();
        res.status(201).json({ message: 'Usuario creado con éxito' });
    } catch (error) {
        res.status(500).json({ error: 'Error en el registro' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [users] = await connection.execute('SELECT * FROM usuarios WHERE email = ? AND contraseña = ?', [email, password]);
        await connection.end();

        if (users.length > 0) {
            res.json({ success: true, user: users[0] });
        } else {
            res.status(401).json({ error: 'Credenciales incorrectas' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Error en el login' });
    }
});

// ==========================================
// ENDPOINTS DE HABILIDADES
// ==========================================

// 1. PRIMERO LA GLOBAL (Para que no choque con otras)
app.get('/api/skills', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute(`
            SELECT h.*, u.nombre as nombre_dueno 
            FROM habilidades h 
            JOIN usuarios u ON h.id_dueno = u.id
        `);
        await connection.end();
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener habilidades' });
    }
});
// Ruta para publicar una nueva habilidad
app.post('/api/skills', async (req, res) => {
    // Extraemos los datos que nos envía el frontend
    const { nombre, categoria, descripcion, id_dueno } = req.body;

    try {
        // Insertamos en la tabla 'habilidades' usando el mismo patrón que el resto de tu código
        const connection = await mysql.createConnection(dbConfig);
        
        const [result] = await connection.execute(
            'INSERT INTO habilidades (id_dueno, nombre, categoria, descripcion) VALUES (?, ?, ?, ?)',
            [id_dueno, nombre, categoria, descripcion]
        );
        
        await connection.end(); // Siempre cerramos la conexión al terminar
        
        // Devolvemos un OK al frontend
        res.status(201).json({ 
            message: 'Habilidad publicada con éxito', 
            id: result.insertId 
        });
    } catch (error) {
        console.error("Error al guardar la habilidad:", error);
        res.status(500).json({ error: 'Fallo interno del servidor' });
    }
});

// Obtener habilidades de un usuario específico
app.get('/api/skills/user/:userId', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute('SELECT * FROM habilidades WHERE id_dueno = ?', [req.params.userId]);
        await connection.end();
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener habilidades' });
    }
});

// Eliminar una habilidad
app.delete('/api/skills/:id', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('DELETE FROM habilidades WHERE id = ?', [req.params.id]);
        await connection.end();
        res.json({ message: "Habilidad eliminada correctamente" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Modificar una habilidad
app.put('/api/skills/:id', async (req, res) => {
    const { nombre, descripcion, categoria } = req.body;
    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute(
            'UPDATE habilidades SET nombre = ?, descripcion = ?, categoria = ? WHERE id = ?',
            [nombre, descripcion, categoria, req.params.id]
        );
        await connection.end();
        res.json({ message: "Habilidad actualizada correctamente" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Buscar habilidades por término (para el Buscador)
app.get('/api/skills/search', async (req, res) => {
    const { q } = req.query;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute(`
            SELECT h.*, u.nombre as nombre_dueno 
            FROM habilidades h 
            JOIN usuarios u ON h.id_dueno = u.id
            WHERE h.nombre LIKE ? OR h.categoria LIKE ? OR h.descripcion LIKE ?
        `, [`%${q}%`, `%${q}%`, `%${q}%`]);
        await connection.end();
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error en la búsqueda' });
    }
});

// ==========================================
// ENDPOINTS DE MENSAJES
// ==========================================

app.get('/api/mensajes/user/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute(
            'SELECT m.*, u.nombre as nombre_emisor, h.nombre as nombre_habilidad FROM mensajes m JOIN usuarios u ON m.emisor_id = u.id JOIN habilidades h ON m.habilidad_id = h.id WHERE m.receptor_id = ? ORDER BY m.fecha DESC', 
            [userId]
        );
        await connection.end();
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener mensajes' });
    }
});

app.post('/api/mensajes', async (req, res) => {
    const { emisor_id, receptor_id, habilidad_id, texto } = req.body;
    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute(
            'INSERT INTO mensajes (emisor_id, receptor_id, habilidad_id, texto) VALUES (?, ?, ?, ?)',
            [emisor_id, receptor_id, habilidad_id, texto]
        );
        await connection.end();
        res.status(201).json({ message: 'Mensaje enviado con éxito' });
    } catch (error) {
        res.status(500).json({ error: 'Error al enviar el mensaje' });
    }
});

// ==========================================
// ENDPOINTS DE ADMINISTRADOR 🛠️
// ==========================================

// Listar TODOS los usuarios
app.get('/api/admin/users', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [users] = await connection.execute('SELECT id, nombre, email, rol, fecha_creacion FROM usuarios');
        await connection.end();
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener lista de usuarios' });
    }
});

// Eliminar un usuario (¡Cuidado! Borra todo lo asociado por el ON DELETE CASCADE de la BD)
app.delete('/api/admin/users/:id', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('DELETE FROM usuarios WHERE id = ?', [req.params.id]);
        await connection.end();
        res.json({ message: "Usuario eliminado por el administrador" });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar usuario' });
    }
});

// Listar TODAS las habilidades de la plataforma
app.get('/api/admin/skills', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [skills] = await connection.execute(`
            SELECT h.*, u.nombre as nombre_dueno 
            FROM habilidades h 
            JOIN usuarios u ON h.id_dueno = u.id
        `);
        await connection.end();
        res.json(skills);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener todas las habilidades' });
    }
});

// Obtener habilidades de un usuario específico (para el admin)
app.get('/api/admin/users/:id/skills', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [skills] = await connection.execute(
            'SELECT * FROM habilidades WHERE id_dueno = ?', 
            [req.params.id]
        );
        await connection.end();
        res.json(skills);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener las habilidades del usuario' });
    }
});

// Eliminar una habilidad específica (ya lo deberías tener, pero asegúrate)
app.delete('/api/admin/skills/:id', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('DELETE FROM habilidades WHERE id = ?', [req.params.id]);
        await connection.end();
        res.json({ message: "Habilidad eliminada por el administrador" });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar la habilidad' });
    }
});
// ==========================================
// LEVANTAR EL SERVIDOR
// ==========================================
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});