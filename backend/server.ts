import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import { connectDB } from './src/config/db';
import authRoutes from './src/routes/auth.routes';
import routeRoutes from './src/routes/route.routes';
import spreadsheetRoutes from './src/routes/spreadsheet.routes';
import clientRoutes from './src/routes/client.routes';
import clientGroupRoutes from './src/routes/clientGroup.routes';
import saleRoutes from './src/routes/sale.routes';
import simpleSaleRoutes from './src/routes/simpleSale.routes';
import userRoutes from './src/routes/user.routes';
import reportRoutes from './src/routes/report.routes';
import { seedUsers } from './src/controllers/auth.controller';

console.log('🚀 [SERVER] Iniciando servidor Maero22 - Sistema Frigorífico...');

// Load environment variables
console.log('⚙️ [SERVER] Cargando variables de entorno...');
dotenv.config({ path: path.join(__dirname, '.env') });

// Verificar variables críticas
const requiredEnvVars = ['MONGO_URI', 'JWT_SECRET'];
for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
        console.error(`❌ [SERVER] Variable de entorno requerida no encontrada: ${envVar}`);
        process.exit(1);
    }
}
console.log('✅ [SERVER] Variables de entorno cargadas correctamente');

// Connect to database
console.log('🗄️ [SERVER] Conectando a la base de datos...');
connectDB();

const app = express();

// Middlewares
console.log('🔧 [SERVER] Configurando middlewares...');
app.use(cors()); // Enable Cross-Origin Resource Sharing
app.use(express.json()); // To parse JSON bodies
console.log('✅ [SERVER] Middlewares configurados');

// API Routes
console.log('🛣️ [SERVER] Configurando rutas de la API...');
app.use('/api/auth', authRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/spreadsheets', spreadsheetRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/client-groups', clientGroupRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/simple-sales', simpleSaleRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);
console.log('✅ [SERVER] Rutas configuradas:');
console.log('   🔐 /api/auth - Autenticación');
console.log('   🛣️ /api/routes - Sistema de navegación');
console.log('   📄 /api/spreadsheets - Planillas Excel');
console.log('   👥 /api/clients - Clientes');
console.log('   📁 /api/client-groups - Grupos de clientes');
console.log('   💰 /api/sales - Ventas');
console.log('   🛒 /api/simple-sales - Ventas simples');
console.log('   👤 /api/users - Gestión de usuarios');
console.log('   📊 /api/reports - Reportes del sistema');

const PORT = process.env.PORT || 5001;

app.listen(PORT, async () => {
  console.log('🎉 [SERVER] Servidor iniciado exitosamente!');
  console.log(`🌐 [SERVER] URL: http://localhost:${PORT}`);
  console.log(`📱 [SERVER] API disponible en: http://localhost:${PORT}/api`);
  
  // Seed initial users into the database on startup
  console.log('🌱 [SERVER] Iniciando seeding de usuarios...');
  await seedUsers();
  console.log('✅ [SERVER] Seeding completado');
  console.log('🎯 [SERVER] Servidor listo para recibir conexiones');
});
