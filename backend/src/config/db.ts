import mongoose from 'mongoose';

export const connectDB = async () => {
    try {
        const mongoUri = process.env.MONGO_URI;
        if (!mongoUri) {
            console.error("❌ [DB] MONGO_URI no está definido en el archivo .env");
            process.exit(1);
        }
        
        console.log('🔌 [DB] Conectando a MongoDB...');
        console.log(`📡 [DB] URI: ${mongoUri.replace(/\/\/[^:]+:[^@]+@/, '//***:***@')}`);
        
        await mongoose.connect(mongoUri);
        
        console.log('✅ [DB] MongoDB conectado exitosamente');
        console.log(`🏢 [DB] Base de datos: ${mongoose.connection.name}`);
        console.log(`🌐 [DB] Host: ${mongoose.connection.host}`);
        console.log(`🔢 [DB] Puerto: ${mongoose.connection.port}`);
        
        // Eventos de conexión
        mongoose.connection.on('connected', () => {
            console.log('🔗 [DB] Mongoose conectado a MongoDB');
        });
        
        mongoose.connection.on('error', (err) => {
            console.error('❌ [DB] Error de conexión de Mongoose:', err);
        });
        
        mongoose.connection.on('disconnected', () => {
            console.log('🔌 [DB] Mongoose desconectado de MongoDB');
        });
        
        // Manejo de cierre graceful
        process.on('SIGINT', async () => {
            console.log('🔄 [DB] Cerrando conexión a MongoDB...');
            await mongoose.connection.close();
            console.log('✅ [DB] Conexión a MongoDB cerrada');
            process.exit(0);
        });
        
    } catch (err: any) {
        console.error('❌ [DB] Error conectando a MongoDB:', err.message);
        // Exit process with failure
        process.exit(1);
    }
};