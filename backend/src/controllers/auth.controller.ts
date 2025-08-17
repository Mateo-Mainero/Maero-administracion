import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User, { IUser } from '../models/User.model';

// @desc    Login user and get token
// @route   POST /api/auth/login
// @access  Public
export const login = async (req: Request, res: Response) => {
    console.log('🔐 [AUTH] Intento de login...');
    console.log('📝 [AUTH] Datos de login:', { username: req.body.username, password: req.body.password ? '***' : 'no password' });
    
    const { username, password } = req.body;

    try {
        // Check for user
        console.log(`🔍 [AUTH] Buscando usuario: ${username}`);
        const user = await User.findOne({ username });
        if (!user) {
            console.log(`❌ [AUTH] Usuario no encontrado: ${username}`);
            return res.status(400).json({ message: 'Credenciales inválidas' });
        }

        console.log(`✅ [AUTH] Usuario encontrado: ${username} (rol: ${user.role})`);

        if (!user.password) {
            console.log(`❌ [AUTH] La cuenta ${username} no tiene contraseña configurada`);
            return res.status(400).json({ message: 'La cuenta no tiene una contraseña configurada.' });
        }

        // Check password
        console.log('🔐 [AUTH] Verificando contraseña...');
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            console.log(`❌ [AUTH] Contraseña incorrecta para usuario: ${username}`);
            return res.status(400).json({ message: 'Credenciales inválidas' });
        }

        console.log(`✅ [AUTH] Contraseña correcta para usuario: ${username}`);

        // Create JWT Payload
        const payload = {
            user: {
                id: user.id,
                role: user.role,
            },
        };

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('❌ [AUTH] JWT_SECRET no está definido en variables de entorno');
            throw new Error('JWT_SECRET is not defined');
        }

        // Sign token
        jwt.sign(
            payload,
            jwtSecret,
            { expiresIn: '8h' },
            (err, token) => {
                if (err) {
                    console.error('❌ [AUTH] Error generando JWT:', err.message);
                    throw err;
                }
                
                // Generar rutas de navegación según el rol
                let routes = {};
                if (user.role === 'admin') {
                    routes = {
                        dashboard: '/admin',
                        spreadsheets: '/admin/spreadsheets',
                        clients: '/admin/clients',
                        sales: '/admin/sales',
                        users: '/admin/users',
                        reports: '/admin/reports',
                        settings: '/admin/settings'
                    };
                } else if (user.role === 'reparto') {
                    routes = {
                        dashboard: `/reparto/${user.username}`,
                        spreadsheets: `/reparto/${user.username}/spreadsheets`,
                        clients: `/reparto/${user.username}/clients`,
                        sales: `/reparto/${user.username}/sales`,
                        newSale: `/reparto/${user.username}/sales/new`,
                        profile: `/reparto/${user.username}/profile`
                    };
                }
                
                console.log(`✅ [AUTH] Login exitoso para usuario: ${username}`);
                console.log(`🎫 [AUTH] Token JWT generado (expira en 8h)`);
                console.log(`🛣️ [AUTH] Rutas generadas para ${username}:`, routes);
                
                res.json({
                    token,
                    role: user.role,
                    username: user.username,
                    userId: user.id,
                    routes
                });
            }
        );
    } catch (err: any) {
        console.error('❌ [AUTH] Error en login:', err.message);
        res.status(500).send('Server error');
    }
};


// @desc    Seed initial users into the database
// @note    This function runs on server startup
export const seedUsers = async () => {
    console.log('🌱 [SEED] Iniciando seeding de usuarios...');
    
    try {
        const userCount = await User.countDocuments();
        if (userCount > 0) {
            console.log(`✅ [SEED] Ya existen ${userCount} usuarios en la base de datos. Seeding omitido.`);
            return;
        }

        console.log('🌱 [SEED] No se encontraron usuarios. Creando usuarios iniciales...');

        const usersToCreate: Array<{ username: string; password: string; role: 'admin' | 'reparto' }> = [
            { username: 'admin', password: 'adminpass', role: 'admin' as const },
        ];
        
        for (let i = 1; i <= 7; i++) {
            usersToCreate.push({
                username: `reparto${i}`,
                password: 'repartopass',
                role: 'reparto' as const
            });
        }
        
        console.log(`👥 [SEED] Creando ${usersToCreate.length} usuarios...`);
        
        // This will trigger the 'pre-save' hook to hash passwords
        await User.create(usersToCreate);

        console.log('✅ [SEED] Usuarios sembrados exitosamente:');
        console.log('   👑 1 usuario administrador (admin)');
        console.log('   🚚 7 usuarios de reparto (reparto1-reparto7)');

    } catch (error) {
        console.error('❌ [SEED] Error sembrando usuarios:', error);
    }
}