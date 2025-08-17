import React, { useState } from 'react';
import { authService } from '../services/authService';
import type { UserRole } from '../App';

interface LoginProps {
  onLogin: (user: { role: UserRole, username: string, token: string }) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const data = await authService.login(username, password);
      onLogin(data);
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión. Verifique sus credenciales.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container-fluid d-flex justify-content-center align-items-center" style={{ minHeight: '100vh', backgroundColor: '#f0f2f5' }}>
      <div className="card text-center soft-shadow" style={{ width: '100%', maxWidth: '400px' }}>
        <div className="card-body p-5">
          <i className="fa-solid fa-gears fs-1 text-primary mb-3"></i>
          <h2 className="card-title mb-2">B&GSystems</h2>
          <p className="text-muted mb-4">Bienvenido. Ingrese sus credenciales.</p>

          <form onSubmit={handleSubmit}>
            <div className="form-floating mb-3">
              <input
                type="text"
                className="form-control"
                id="usernameInput"
                placeholder="admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
              <label htmlFor="usernameInput">Usuario</label>
            </div>
            <div className="form-floating mb-3">
              <input
                type="password"
                className="form-control"
                id="passwordInput"
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <label htmlFor="passwordInput">Contraseña</label>
            </div>

            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}

            <div className="d-grid">
              <button className="btn btn-primary btn-lg" type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    <span className="ms-2">Ingresando...</span>
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-right-to-bracket me-2"></i>
                    Ingresar
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;