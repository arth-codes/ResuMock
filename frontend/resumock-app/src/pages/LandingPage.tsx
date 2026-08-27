import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { PasswordInput } from '../components/PasswordInput';
import { login, signup, forgotPassword } from '../lib/api';


type AuthTab = 'login' | 'signup';

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const navigate = useNavigate();

  // WebGL shader background — preserved exactly from the approved static design
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const syncSize = () => {
      const w = canvas.clientWidth || 1280;
      const h = canvas.clientHeight || 720;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl') as WebGLRenderingContext | null;
    if (!gl) return () => window.removeEventListener('resize', syncSize);

    const vs = `attribute vec2 a_position; varying vec2 v_uv; void main() { v_uv = a_position * 0.5 + 0.5; gl_Position = vec4(a_position, 0.0, 1.0); }`;
    const fs = `precision highp float; varying vec2 v_uv; uniform float u_time; void main() {
      vec2 uv = v_uv;
      float d = distance(uv, vec2(0.5 + 0.1 * sin(u_time * 0.2), 0.5 + 0.1 * cos(u_time * 0.3)));
      vec3 c1 = vec3(0.066, 0.082, 0.039);
      vec3 c2 = vec3(0.098, 0.075, 0.122);
      gl_FragColor = vec4(mix(c1, c2, smoothstep(0.0, 1.0, d)), 1.0);
    }`;

    function cs(type: number, src: string) {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, src); gl!.compileShader(s); return s;
    }
    const prog = gl.createProgram()!;
    gl.attachShader(prog, cs(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, cs(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog); gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(prog, 'a_position');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    let raf: number;
    function render(t: number) {
      gl!.viewport(0, 0, canvas!.width, canvas!.height);
      if (uTime) gl!.uniform1f(uTime, t * 0.001);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(render);
    }
    render(0);

    return () => { window.removeEventListener('resize', syncSize); cancelAnimationFrame(raf); };
  }, []);

  const [error, setError] = useState('');
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');
    setForgotLoading(true);
    try {
      const res = await forgotPassword(forgotEmail);
      setForgotSuccess(res.message || 'Reset link has been sent!');
      setForgotEmail('');
    } catch (err: any) {
      setForgotError(err.message || 'Failed to send reset link.');
    } finally {
      setForgotLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      if (activeTab === 'login') {
        await login(email, password);
      } else {
        await signup(email, password, name);
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    }
  }

  return (
    <div className="bg-[var(--color-surface)] text-[var(--color-on-surface)] min-h-screen flex flex-col overflow-x-hidden relative">
      {/* Top Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[var(--color-surface)]/90 backdrop-blur-md border-b border-[var(--color-outline-variant)]/40 py-4 transition-all duration-300">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 lg:px-12 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center font-extrabold text-lg">R</div>
            <span className="text-2xl font-black tracking-tight text-[var(--color-on-surface)]">ResuMock</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-[var(--color-on-surface-variant)]">
            <a href="#features" className="hover:text-[var(--color-primary)] transition-colors">Features</a>
            <a href="#preview" className="hover:text-[var(--color-primary)] transition-colors">Preview</a>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-36 pb-24 md:pt-40 md:pb-28 overflow-hidden flex items-center min-h-[calc(100vh-80px)]">
        {/* WebGL canvas background */}
        <div className="absolute inset-0 w-full h-full z-0 opacity-40 pointer-events-none">
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-6 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center w-full">
          {/* Hero Copy Left Column */}
          <div className="lg:col-span-7 space-y-8 flex flex-col justify-center">
            <div className="inline-self-start inline-block px-4 py-1.5 rounded-full border border-[var(--color-primary)] bg-[var(--color-primary)]/10">
              <span className="text-xs font-semibold text-[var(--color-primary)] uppercase tracking-widest">AI-Powered Interview Practice</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-[1.15] tracking-tight text-[var(--color-on-surface)]">
              Master your next interview with <span className="text-gradient">precision</span>.
            </h1>
            <p className="text-base md:text-lg text-[var(--color-on-surface-variant)] max-w-xl leading-relaxed">
              Custom mock interviews generated from your resume and target job role. Experience realistic DSA, project, and behavioral questions powered by multi-agent AI.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <button
                onClick={() => { setActiveTab('signup'); document.getElementById('auth-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}
                className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-8 py-4 text-base bg-[var(--color-primary)] text-[var(--color-on-primary)] shadow-xl hover:bg-[var(--color-primary-hover)] hover:-translate-y-px"
              >
                Start Practicing Free
                <span className="material-symbols-outlined text-lg">arrow_forward</span>
              </button>
            </div>
          </div>

          {/* Embedded Auth Card Right Column */}
          <div className="lg:col-span-5 w-full flex justify-center lg:justify-end">
            <div
              id="auth-card"
              className="w-full max-w-md bg-[var(--color-surface-high)]/90 border border-[var(--color-outline-variant)] rounded-3xl p-8 shadow-2xl backdrop-blur-xl transition-all"
            >
              {showForgot ? (
                <div>
                  <div className="flex items-center gap-2 mb-6">
                    <button
                      onClick={() => { setShowForgot(false); setForgotError(''); setForgotSuccess(''); }}
                      className="p-1.5 rounded-full hover:bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] transition-colors bg-transparent border-none outline-none cursor-pointer"
                      type="button"
                    >
                      <span className="material-symbols-outlined text-sm flex items-center">arrow_back</span>
                    </button>
                    <h3 className="text-sm font-bold text-[var(--color-on-surface)]">Forgot Password</h3>
                  </div>

                  <form onSubmit={handleForgotSubmit} className="space-y-5">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1.5">Email Address</label>
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={e => setForgotEmail(e.target.value)}
                        placeholder="Enter your registered email"
                        className="w-full px-4 py-3 bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-xl text-[var(--color-on-surface)] text-sm focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] outline-none transition-colors"
                      />
                    </div>

                    {forgotError && (
                      <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-xs font-semibold">
                        {forgotError}
                      </div>
                    )}

                    {forgotSuccess && (
                      <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs font-semibold">
                        {forgotSuccess}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 py-3.5 text-sm bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50"
                    >
                      {forgotLoading ? 'Sending…' : 'Send Reset Link'}
                    </button>
                  </form>
                </div>
              ) : (
                <>
                  {/* Auth Tabs */}
                  <div className="flex border-b border-[var(--color-outline-variant)] mb-6">
                    {(['login', 'signup'] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`flex-1 pb-3 text-sm font-bold border-b-2 transition-all ${activeTab === tab
                          ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                          : 'border-transparent text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]'
                          }`}
                      >
                        {tab === 'login' ? 'Log in' : 'Sign up'}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    {activeTab === 'signup' && (
                      <div>
                        <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1.5">Full Name</label>
                        <input
                          type="text" value={name} onChange={e => setName(e.target.value)}
                          placeholder="Alex Chen"
                          className="w-full px-4 py-3 bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-xl text-[var(--color-on-surface)] text-sm focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] outline-none transition-colors"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1.5">Email Address</label>
                      <input
                        type="email" required value={email} onChange={e => setEmail(e.target.value)}
                        placeholder="Enter your Email address"
                        className="w-full px-4 py-3 bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-xl text-[var(--color-on-surface)] text-sm focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1.5">Password</label>
                      <PasswordInput
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="Enter your Password"
                        inputClassName="px-4 py-3 bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-xl text-[var(--color-on-surface)] text-sm focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] outline-none transition-colors"
                      />
                    </div>
                    {error && (
                      <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-xs font-semibold">
                        {error}
                      </div>
                    )}
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 py-3.5 text-sm bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)]"
                    >
                      {activeTab === 'login' ? 'Enter ResuMock' : 'Create Account'}
                    </button>

                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={() => setShowForgot(true)}
                        className="text-xs text-[var(--color-primary)] hover:underline cursor-pointer bg-transparent border-none outline-none"
                      >
                        Forgot your password?
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 bg-[var(--color-dark-section)] py-24 md:py-32 border-t border-[var(--color-outline-variant)]/30">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-[var(--color-on-surface)] tracking-tight">Precision-Engineered Preparation</h2>
            <div className="w-16 h-1 bg-[var(--color-primary)] mx-auto rounded-full" />
          </div>
          {/* Responsive grid: Desktop 4 cards, Tablet 2 cards, Mobile 1 card */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {[
              { icon: 'description', title: 'Resume-Aware', desc: 'Tailored scenarios generated directly from your experience and project achievements.' },
              { icon: 'timer', title: 'Real Pacing', desc: 'Timed interview sessions that replicate the pressure of live assessments.' },
              { icon: 'code', title: 'Instant Code Grading', desc: 'Judge0 integration tests algorithm correctness, time complexity, and edge cases.' },
              { icon: 'analytics', title: 'SWOT Analytics', desc: 'Deep strength & weakness breakdown with actionable AI recommendations.' },
            ].map(f => (
              <div key={f.title} className="p-6 md:p-8 rounded-2xl bg-[var(--color-surface-high)] border border-[var(--color-outline-variant)] hover:border-[var(--color-primary)]/50 transition-all group flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center mb-5 group-hover:bg-[var(--color-primary)] group-hover:text-[var(--color-on-primary)] transition-colors">
                    <span className="material-symbols-outlined">{f.icon}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[var(--color-on-surface)] mb-2">{f.title}</h3>
                  <p className="text-sm text-[var(--color-on-surface-variant)] leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Preview Section */}
      <section id="preview" className="relative z-10 py-24 md:py-32 bg-[var(--color-surface)] border-t border-[var(--color-outline-variant)]/20">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6 w-full">
            <div className="p-6 bg-[var(--color-surface-high)] border border-[var(--color-outline-variant)] rounded-3xl shadow-2xl">
              <div className="bg-[var(--color-dark-section)] rounded-xl overflow-hidden border border-[var(--color-outline-variant)]">
                <div className="px-4 py-3 border-b border-[var(--color-outline-variant)] flex items-center justify-between bg-[var(--color-surface-container)]">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
                    <span className="w-3 h-3 rounded-full bg-yellow-500 inline-block" />
                    <span className="w-3 h-3 rounded-full bg-green-500 inline-block" />
                  </div>
                  <span className="text-xs font-semibold text-[var(--color-on-surface-variant)]">Session #4421 • Full-Stack Developer</span>
                </div>
                <div className="p-6 space-y-4 text-sm">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center font-bold text-xs shrink-0">AI</div>
                    <div className="bg-[var(--color-surface-container)] p-4 rounded-2xl rounded-tl-none border border-[var(--color-outline-variant)] text-[var(--color-on-surface)]">
                      "Based on your resume, you built a distributed chat application. How did you ensure websocket message delivery during scale spikes?"
                    </div>
                  </div>
                  <div className="flex gap-3 justify-end">
                    <div className="bg-[var(--color-secondary)]/20 p-4 rounded-2xl rounded-tr-none border border-[var(--color-secondary)]/30 text-[var(--color-on-surface)]">
                      "I implemented Redis Pub/Sub with ACK heartbeats to redistribute dropped connections..."
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[var(--color-secondary)] text-white flex items-center justify-center font-bold text-xs shrink-0">YOU</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-[var(--color-on-surface)] leading-tight tracking-tight">Experience realism like never before.</h2>
            <p className="text-base text-[var(--color-on-surface-variant)] leading-relaxed">
              ResuMock evaluates your code, system design, and soft skills simultaneously—providing real-time feedback and detailed post-interview reports.
            </p>
            <ul className="space-y-4 pt-2">
              {[
                'Multi-Phase DSA, System Design & Behavioral Questions',
                'Automated Integrity & Anti-Cheating Logs',
                'Interactive Follow-Up AI Chatbot for Every Session',
              ].map(item => (
                <li key={item} className="flex items-center gap-3 text-sm md:text-base text-[var(--color-on-surface)] font-medium">
                  <span className="material-symbols-outlined text-[var(--color-primary)] text-xl">check_circle</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 bg-[var(--color-surface-lowest)] border-t border-[var(--color-outline-variant)]/40 py-10">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-[var(--color-on-surface-variant)]">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center font-bold text-xs">R</div>
            <span className="font-bold text-[var(--color-on-surface)]">ResuMock</span> © 2026. All rights reserved.
          </div>
          <div className="flex gap-6 font-semibold">
            <a href="#" className="hover:text-[var(--color-primary)] transition-colors">Privacy</a>
            <a href="#" className="hover:text-[var(--color-primary)] transition-colors">Terms</a>
            <a href="#" className="hover:text-[var(--color-primary)] transition-colors">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
