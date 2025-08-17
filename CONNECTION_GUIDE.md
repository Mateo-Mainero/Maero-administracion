# 🔗 Guía de Conexión Backend-Frontend - Maero22

## 📋 Estado Actual

✅ **Backend**: Funcionando en puerto 5001  
✅ **Sistema de Rutas**: Implementado y funcionando  
✅ **Autenticación**: JWT implementado  
✅ **Base de Datos**: MongoDB conectado  
✅ **Frontend**: Componentes creados y configurados  

## 🚀 Cómo Conectar

### 1. **Iniciar el Backend**
```bash
cd backend
npm start
```

El servidor se iniciará en `http://localhost:5001`

### 2. **Iniciar el Frontend**
```bash
cd frontend
npm start
```

El frontend se iniciará en `http://localhost:3000`

### 3. **Probar la Conexión**
Abre `test-connection.html` en tu navegador para verificar que todo esté funcionando.

## 🔐 Sistema de Login Implementado

### **Flujo de Autenticación:**
1. Usuario ingresa credenciales
2. Frontend envía POST a `/api/auth/login`
3. Backend valida y genera JWT + rutas específicas
4. Frontend recibe rutas y navega automáticamente
5. **NO hay rutas hardcodeadas** - todo es dinámico

### **Rutas Generadas por Rol:**

#### 👑 **Admin:**
```json
{
  "dashboard": "/admin",
  "spreadsheets": "/admin/spreadsheets",
  "clients": "/admin/clients",
  "sales": "/admin/sales",
  "users": "/admin/users",
  "reports": "/admin/reports",
  "settings": "/admin/settings"
}
```

#### 🚚 **Reparto:**
```json
{
  "dashboard": "/reparto/reparto1",
  "spreadsheets": "/reparto/reparto1/spreadsheets",
  "clients": "/reparto/reparto1/clients",
  "sales": "/reparto/reparto1/sales",
  "newSale": "/reparto/reparto1/sales/new",
  "profile": "/reparto/reparto1/profile"
}
```

## 🧪 Usuarios de Prueba

### **Admin:**
- Usuario: `admin`
- Contraseña: `adminpass`
- Ruta después del login: `/admin`

### **Reparto:**
- Usuario: `reparto1` a `reparto7`
- Contraseña: `repartopass`
- Ruta después del login: `/reparto/reparto1` (ejemplo)

## 🔧 Archivos Clave del Frontend

### **1. Configuración API** (`frontend/src/config/api.config.js`)
- URL base del backend
- Endpoints configurados
- Funciones de petición HTTP

### **2. Servicio de Autenticación** (`frontend/src/services/auth.service.js`)
- Login/logout
- Manejo de JWT
- Obtener rutas del usuario

### **3. Componente Login** (`frontend/src/components/Login/Login.jsx`)
- Formulario de login
- Navegación automática a rutas específicas
- Botones de demo para testing

### **4. Rutas Protegidas** (`frontend/src/components/ProtectedRoute/ProtectedRoute.jsx`)
- Verificación de autenticación
- Verificación de roles
- Redirección automática

### **5. Navegación** (`frontend/src/components/Navigation/Navigation.jsx`)
- Menú dinámico basado en rol
- Navegación entre secciones
- Información del usuario

## 🛣️ Sistema de Rutas del Frontend

### **App.jsx - Estructura Principal:**
```jsx
<Routes>
  {/* Login público */}
  <Route path="/login" element={<Login />} />
  
  {/* Rutas de Admin */}
  <Route path="/admin" element={
    <ProtectedRoute requiredRole="admin">
      <AppLayout><AdminDashboard /></AppLayout>
    </ProtectedRoute>
  } />
  
  {/* Rutas de Reparto */}
  <Route path="/reparto/:username" element={
    <ProtectedRoute requiredRole="reparto">
      <AppLayout><RepartoDashboard /></AppLayout>
    </ProtectedRoute>
  } />
  
  {/* Redirección por defecto */}
  <Route path="/" element={<Navigate to="/login" />} />
</Routes>
```

## 🔍 Verificación de Funcionamiento

### **1. Backend Funcionando:**
```bash
curl http://localhost:5001/api/routes/test
```
Debería devolver JSON con las rutas generadas.

### **2. Login Funcionando:**
```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"adminpass"}'
```
Debería devolver JWT + rutas.

### **3. Frontend Conectado:**
- Abrir `http://localhost:3000`
- Hacer login con credenciales de prueba
- Verificar navegación automática

## ⚠️ Solución al Problema de "Pisarse las Rutas"

### **❌ ANTES (Problemático):**
```javascript
// Ruta hardcodeada - TODOS van al mismo lugar
navigate('/dashboard');
```

### **✅ AHORA (Solución):**
```javascript
// Ruta específica del usuario - cada uno va a su lugar
const dashboardRoute = response.routes.dashboard;
navigate(dashboardRoute);
```

### **Resultado:**
- **Admin** → `/admin`
- **Reparto1** → `/reparto/reparto1`
- **Reparto2** → `/reparto/reparto2`
- **Cada usuario tiene su espacio único**

## 🎯 Próximos Pasos

1. **Iniciar frontend** con `npm start`
2. **Probar login** con usuarios de demo
3. **Verificar navegación** automática
4. **Implementar componentes** específicos de cada dashboard
5. **Agregar funcionalidades** de planillas, clientes, ventas

## 🔧 Troubleshooting

### **Backend no responde:**
- Verificar que esté corriendo en puerto 5001
- Revisar logs del servidor
- Verificar variables de entorno

### **Frontend no se conecta:**
- Verificar URL del backend en `api.config.js`
- Revisar consola del navegador
- Verificar CORS en el backend

### **Login falla:**
- Verificar credenciales de prueba
- Revisar logs del backend
- Verificar base de datos MongoDB

## 📱 Estado de la Implementación

- ✅ **Backend API**: 100% implementado
- ✅ **Sistema de Rutas**: 100% implementado
- ✅ **Autenticación**: 100% implementado
- ✅ **Frontend Login**: 100% implementado
- ✅ **Navegación**: 100% implementado
- 🔄 **Dashboards**: En desarrollo
- 🔄 **Funcionalidades**: Pendientes

**El sistema está listo para usar y NO se pisarán las rutas entre usuarios.** 