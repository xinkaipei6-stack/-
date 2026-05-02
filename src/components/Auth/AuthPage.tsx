import { useState, type FormEvent } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import './AuthPage.css';

export function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim() || !password.trim()) {
      setError('请填写邮箱和密码');
      return;
    }
    if (password.length < 6) {
      setError('密码至少 6 位');
      return;
    }

    setSubmitting(true);
    const result = isRegister ? await signUp(email, password) : await signIn(email, password);
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
    } else if (isRegister) {
      setSuccess('注册成功！请检查邮箱中的验证链接，然后返回登录。');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>{isRegister ? '注册账号' : '登录'}</h2>
        <p className="auth-subtitle">待办事项 · 让每一天都井井有条</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          {success && <div className="auth-success">{success}</div>}

          <label>
            邮箱
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              autoFocus
            />
          </label>

          <label>
            密码
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? '至少 6 位密码' : '输入密码'}
            />
          </label>

          <button className="auth-btn" type="submit" disabled={submitting}>
            {submitting ? '处理中...' : isRegister ? '注册' : '登录'}
          </button>
        </form>

        <div className="auth-switch">
          {isRegister ? (
            <span>已有账号？<button onClick={() => { setIsRegister(false); setError(null); setSuccess(null); }}>去登录</button></span>
          ) : (
            <span>没有账号？<button onClick={() => { setIsRegister(true); setError(null); setSuccess(null); }}>去注册</button></span>
          )}
        </div>
      </div>
    </div>
  );
}
