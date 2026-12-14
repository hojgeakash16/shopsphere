import { useState } from 'react';
import { api } from '../api.js';

export default function Login({ onSignIn, onError }) {
  const [register, setRegister] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    try {
      onSignIn(await api(`/users/${register ? 'register' : 'login'}`, { method: 'POST', body }));
    } catch (err) { onError(err); }
  }

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h2>{register ? 'Create account' : 'Sign in'}</h2>
      {register && <label>Name<input name="name" required /></label>}
      <label>Email<input name="email" type="email" required /></label>
      <label>Password<input name="password" type="password" minLength="8" required /></label>
      <button type="submit">{register ? 'Register' : 'Sign in'}</button>
      <button type="button" className="link" onClick={() => setRegister(!register)}>
        {register ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
  );
}
