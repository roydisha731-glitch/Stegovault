import React, { useState } from 'react';
import { 
  BookOpen, 
  Layers, 
  Binary, 
  Lock, 
  Terminal, 
  Shield, 
  FileCheck2, 
  ArrowRight, 
  Key, 
  AlertCircle, 
  CheckCircle2, 
  Code2, 
  Cpu, 
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';

export default function DocsPage() {
  const [activeTab, setActiveTab] = useState('architecture');
  const [copiedCode, setCopiedCode] = useState(null);

  const navSections = [
    { id: 'architecture', title: 'System Architecture', icon: Layers, badge: 'Overview' },
    { id: 'steganography', title: 'LSB Steganography', icon: Binary, badge: 'Core' },
    { id: 'encryption', title: 'AES-GCM & Scrypt', icon: Lock, badge: 'Crypto' },
    { id: 'api', title: 'REST API Reference', icon: Terminal, badge: '4 Endpoints' },
    { id: 'security', title: 'Security Controls', icon: Shield, badge: 'Hardening' },
    { id: 'testing', title: 'Testing & Verification', icon: FileCheck2, badge: '54 Tests' },
  ];

  const handleCopyCode = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 py-4 text-left">
      {/* Documentation Header */}
      <div className="space-y-2 border-b border-slate-800 pb-6">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-950/70 border border-cyan-800/50 text-xs font-mono text-cyan-400">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Interactive Technical Manual</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-100">
          StegoVault Documentation
        </h1>
        <p className="text-sm sm:text-base text-slate-400 max-w-3xl leading-relaxed">
          Technical documentation for architecture, security, APIs, steganography, encryption, and testing.
        </p>
      </div>

      {/* Main Documentation Dashboard Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sidebar Navigation */}
        <div className="lg:col-span-4 sticky top-24 space-y-3">
          <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 px-2">
            Documentation Modules
          </div>

          <div className="space-y-1.5 bg-slate-900/60 border border-slate-800 p-2 rounded-2xl backdrop-blur-sm">
            {navSections.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-medium transition cursor-pointer text-left ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-950/80 to-slate-900 text-cyan-300 border border-cyan-500/50 shadow-md shadow-cyan-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                    <span className="font-semibold">{item.title}</span>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    isActive 
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-700/60' 
                      : 'bg-slate-950 text-slate-500 border-slate-800'
                  }`}>
                    {item.badge}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 text-[11px] font-mono text-slate-400 space-y-2">
            <div className="text-cyan-400 font-bold flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Offline Ready</span>
            </div>
            <p className="leading-relaxed">
              All documentation is statically rendered in-memory without requiring active network requests.
            </p>
          </div>
        </div>

        {/* Right Content Area */}
        <div className="lg:col-span-8 space-y-8 min-h-[500px]">
          {/* SECTION 1: ARCHITECTURE */}
          {activeTab === 'architecture' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center space-x-2 text-cyan-400 font-mono text-xs uppercase font-bold">
                  <Layers className="w-4 h-4" />
                  <span>Architecture Overview</span>
                </div>
                <h2 className="text-xl font-bold text-slate-100">End-to-End System Pipeline</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  StegoVault is architected around a decoupled, multi-tiered pipeline guaranteeing that raw plaintexts never touch pixel buffers, and image streams are strictly contained in volatile memory.
                </p>
              </div>

              {/* Data Flow Diagram Card */}
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4 font-mono text-xs">
                <h3 className="text-sm font-bold text-slate-200 font-sans">Data Flow Architecture</h3>
                
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-slate-300">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-cyan-400 font-bold">Client Tier (React 19 + Vite)</span>
                    <span className="text-slate-500">Multipart Stream</span>
                  </div>
                  <div className="flex justify-center text-slate-500">↓ HTTP /api/stego/*</div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-teal-400 font-bold">API Gateway (FastAPI / Uvicorn)</span>
                    <span className="text-slate-500">Magic Bytes & Bomb Verification</span>
                  </div>
                  <div className="flex justify-center text-slate-500">↓ Ephemeral In-Memory Buffer (io.BytesIO)</div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-emerald-400 font-bold">Cryptography Service (AES-256-GCM + Scrypt)</span>
                    <span className="text-slate-500">Key Derivation & AEAD Cipher</span>
                  </div>
                  <div className="flex justify-center text-slate-500">↓ Authenticated Container</div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-blue-400 font-bold">Steganography Engine (Pillow C-Level LSB)</span>
                    <span className="text-slate-500">Sequential RGB Embedding (3 bits/px)</span>
                  </div>
                </div>
              </div>

              {/* Tier Responsibilities Table */}
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4">
                <h3 className="text-sm font-bold text-slate-200">Layer Responsibilities</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="pb-3 font-semibold">Tier</th>
                        <th className="pb-3 font-semibold">Components</th>
                        <th className="pb-3 font-semibold">Security Function</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-300">
                      <tr>
                        <td className="py-2.5 font-bold text-cyan-400">Presentation</td>
                        <td className="py-2.5">React 19, Tailwind CSS v4</td>
                        <td className="py-2.5">Client validation, real-time capacity meter, zero local storage.</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-teal-400">API Layer</td>
                        <td className="py-2.5">FastAPI, Pydantic, CORS</td>
                        <td className="py-2.5">Decompression bomb guard, magic byte inspection, sanitized errors.</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-emerald-400">Crypto Engine</td>
                        <td className="py-2.5">AES-256-GCM, Scrypt KDF</td>
                        <td className="py-2.5">128-bit MAC tag, 16-byte random salt, 12-byte nonce generation.</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-blue-400">Stego Engine</td>
                        <td className="py-2.5">Pillow, LSB Bytearrays</td>
                        <td className="py-2.5">RGB channel replacement, alpha plane bypass, capacity limits.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: STEGANOGRAPHY */}
          {activeTab === 'steganography' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center space-x-2 text-emerald-400 font-mono text-xs uppercase font-bold">
                  <Binary className="w-4 h-4" />
                  <span>Steganographic Theory & Mechanics</span>
                </div>
                <h2 className="text-xl font-bold text-slate-100">Least Significant Bit (LSB) Encoding</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Steganography conceals the existence of secret communications by embedding payload bits into innocent cover media. StegoVault implements spatial-domain LSB embedding across 24-bit lossless PNG and BMP images.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-cyan-400 uppercase">Pixel Channel Mapping</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Each pixel has Red, Green, and Blue channels (0–255). Replacing bit 0 changes the color intensity by at most $\pm 1$ ($1/255 \approx 0.39\%$), which is undetectable to the human visual system.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-emerald-400 uppercase">Alpha Channel Protection</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    In RGBA images, the Alpha channel controls transparency. Modifying alpha bits creates halos or transparency glitches. StegoVault deliberately bypasses the Alpha channel, preserving transparency intact.
                  </p>
                </div>
              </div>

              {/* Capacity Formula Card */}
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-slate-200 font-mono">Payload Capacity Mathematical Formula</h3>
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-300 space-y-2">
                  <div>Total Usable Bits = Width × Height × 3 channels</div>
                  <div>Raw Capacity (Bytes) = ⌊(Width × Height × 3) / 8⌋</div>
                  <div>Net Usable Message Capacity = Raw Capacity - 12 Bytes Overhead</div>
                </div>
                <p className="text-xs text-slate-400">
                  The 12-byte header overhead consists of an 8-byte magic identifier (<code className="text-cyan-400">b"STEGOV01"</code>) and a 4-byte big-endian payload length integer.
                </p>
              </div>

              {/* Stego Limitations Card */}
              <div className="p-5 rounded-2xl bg-amber-950/30 border border-amber-900/50 text-xs text-amber-200/90 leading-relaxed space-y-1.5">
                <div className="font-bold font-mono flex items-center space-x-1.5 text-amber-400">
                  <AlertCircle className="w-4 h-4" />
                  <span>Steganography Limitations</span>
                </div>
                <p>
                  Spatial-domain LSB steganography is fragile against lossy recompression (JPEG), image resizing, or transcoding by social media platforms. The image carrier must remain in a lossless format (PNG or BMP).
                </p>
              </div>
            </div>
          )}

          {/* SECTION 3: ENCRYPTION */}
          {activeTab === 'encryption' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center space-x-2 text-cyan-400 font-mono text-xs uppercase font-bold">
                  <Lock className="w-4 h-4" />
                  <span>Cryptographic Engine</span>
                </div>
                <h2 className="text-xl font-bold text-slate-100">AES-256-GCM & Scrypt Key Derivation</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  StegoVault integrates industry-standard Authenticated Encryption with Associated Data (AEAD) to protect message confidentiality and guarantee tamper detection.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-cyan-400">Scrypt KDF Parameters</h4>
                  <ul className="text-xs text-slate-300 font-mono space-y-1">
                    <li>• Cost parameter (N): 16,384 (2¹⁴)</li>
                    <li>• Block size (r): 8</li>
                    <li>• Parallelization (p): 1</li>
                    <li>• Derived key length: 32 bytes (256 bits)</li>
                    <li>• Salt: 16-byte random (os.urandom)</li>
                  </ul>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-emerald-400">AES-256-GCM Parameters</h4>
                  <ul className="text-xs text-slate-300 font-mono space-y-1">
                    <li>• Cipher: AES Galois/Counter Mode</li>
                    <li>• Key length: 256 bits</li>
                    <li>• Nonce (IV): 12-byte random (96 bits)</li>
                    <li>• Authentication tag: 16 bytes (128 bits)</li>
                    <li>• Authenticated Data (AAD): SVCR + v01</li>
                  </ul>
                </div>
              </div>

              {/* Tamper Detection & Wrong Password Behavior */}
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-slate-200">Tamper Detection & Error Safety</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  During decryption, AES-GCM performs constant-time verification of the 128-bit authentication tag before releasing any plaintext.
                </p>
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-400 space-y-2">
                  <div><span className="text-red-400 font-bold">Wrong Password:</span> Scrypt derives a mismatched key. Authentication tag check fails instantly.</div>
                  <div><span className="text-amber-400 font-bold">Bit Modification:</span> If any pixel bit is changed in transit, tag validation aborts.</div>
                  <div><span className="text-emerald-400 font-bold">Result:</span> Returns HTTP 400 with a clean error; zero plaintext fragments leaked.</div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: API REFERENCE */}
          {activeTab === 'api' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center space-x-2 text-teal-400 font-mono text-xs uppercase font-bold">
                  <Terminal className="w-4 h-4" />
                  <span>REST API Reference</span>
                </div>
                <h2 className="text-xl font-bold text-slate-100">Endpoints Specification</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  FastAPI service exposing multipart file processing and JSON endpoints with zero disk persistence.
                </p>
              </div>

              {/* Endpoint 1: GET /api/health */}
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-1 rounded-md bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-mono font-bold">GET</span>
                    <span className="font-mono text-sm font-bold text-slate-200">/api/health</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">200 OK</span>
                </div>
                <p className="text-xs text-slate-300">Verifies backend operational status.</p>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-300">
                  {`{"status": "ok"}`}
                </div>
              </div>

              {/* Endpoint 2: POST /api/stego/encode */}
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-1 rounded-md bg-cyan-950 text-cyan-400 border border-cyan-800 text-xs font-mono font-bold">POST</span>
                    <span className="font-mono text-sm font-bold text-slate-200">/api/stego/encode</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">multipart/form-data</span>
                </div>
                <p className="text-xs text-slate-300">Encrypts plaintext with AES-256-GCM and embeds ciphertext into PNG LSBs.</p>
                <div className="text-xs font-mono text-slate-400 space-y-1">
                  <div><strong>Inputs:</strong> <code className="text-slate-300">image</code> (File), <code className="text-slate-300">message</code> (string), <code className="text-slate-300">password</code> (string)</div>
                  <div><strong>Output:</strong> Binary PNG file stream (<code className="text-slate-300">image/png</code>)</div>
                  <div><strong>Errors:</strong> 400 (Empty fields/capacity exceeded), 413 (File &gt; 15MB), 422 (Missing inputs)</div>
                </div>
              </div>

              {/* Endpoint 3: POST /api/stego/decode */}
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-1 rounded-md bg-cyan-950 text-cyan-400 border border-cyan-800 text-xs font-mono font-bold">POST</span>
                    <span className="font-mono text-sm font-bold text-slate-200">/api/stego/decode</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">application/json</span>
                </div>
                <p className="text-xs text-slate-300">Extracts LSB bitplane, verifies authentication tag, and decrypts secret message.</p>
                <div className="text-xs font-mono text-slate-400 space-y-1">
                  <div><strong>Inputs:</strong> <code className="text-slate-300">image</code> (File), <code className="text-slate-300">password</code> (string)</div>
                  <div><strong>Output:</strong> <code className="text-slate-300">{`{"success": true, "message": "Secret text"}`}</code></div>
                  <div><strong>Errors:</strong> 400 (Wrong password, tampered bits, missing StegoVault payload)</div>
                </div>
              </div>

              {/* Endpoint 4: POST /api/stego/analyze */}
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-1 rounded-md bg-cyan-950 text-cyan-400 border border-cyan-800 text-xs font-mono font-bold">POST</span>
                    <span className="font-mono text-sm font-bold text-slate-200">/api/stego/analyze</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">application/json</span>
                </div>
                <p className="text-xs text-slate-300">Inspects image dimensions, capacity, carrier signature, and computes optional MSE/PSNR.</p>
                <div className="text-xs font-mono text-slate-400 space-y-1">
                  <div><strong>Inputs:</strong> <code className="text-slate-300">image</code> (File), optional <code className="text-slate-300">original_image</code> (File)</div>
                  <div><strong>Output:</strong> Dimensions, mode, file_size, capacity_bytes, has_stego_payload, comparison</div>
                  <div><strong>Errors:</strong> 400 (Invalid image, dimension mismatch during comparison)</div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: SECURITY */}
          {activeTab === 'security' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center space-x-2 text-cyan-400 font-mono text-xs uppercase font-bold">
                  <Shield className="w-4 h-4" />
                  <span>Defensive Security Architecture</span>
                </div>
                <h2 className="text-xl font-bold text-slate-100">Application Hardening & Safeguards</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  StegoVault employs strict input validation, defensive resource limits, and privacy guarantees to defend against common web and binary exploits.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-cyan-400 uppercase">Anti-Extension Spoofing</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Client-provided file extensions and MIME headers are untrusted. StegoVault inspects binary magic bytes (<code className="text-cyan-400">\x89PNG\r\n\x1a\n</code> and <code className="text-cyan-400">BM</code>) before processing.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-emerald-400 uppercase">Decompression Bomb Defense</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Pillow pixel ceiling is bounded at 25 Megapixels with maximum dimensions of 4096×4096 px. Prevents memory exhaustion attacks via compressed pixel zip bombs.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-teal-400 uppercase">Zero Disk Persistence</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Cover images, stego images, secret plaintexts, and passphrases are never written to disk or recorded in database tables. All buffers run strictly in RAM.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <h4 className="text-xs font-bold font-mono text-amber-400 uppercase">Sanitized Error Output</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Internal Python stack traces, line numbers, and server filesystem paths (<code className="text-amber-400">C:\...</code>) are completely masked in API responses.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 6: TESTING */}
          {activeTab === 'testing' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center space-x-2 text-emerald-400 font-mono text-xs uppercase font-bold">
                  <FileCheck2 className="w-4 h-4" />
                  <span>Quality Assurance & Verification</span>
                </div>
                <h2 className="text-xl font-bold text-slate-100">Automated Test Suites (54 Tests)</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  StegoVault is validated using automated Pytest and HTTPX suites covering unit algorithms, API contracts, fidelity calculations, and edge cases.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-200 font-mono">Test Catalog Summary</h3>
                  <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 border border-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                    100% Passing (54 / 54)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <span className="text-cyan-400 font-bold">test_steganography.py (13 Tests)</span>
                    <p className="text-slate-400 font-sans text-[11px]">Normal, empty, long, unicode text; capacity bounds; alpha preservation.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <span className="text-emerald-400 font-bold">test_encryption.py (14 Tests)</span>
                    <p className="text-slate-400 font-sans text-[11px]">Scrypt KDF; AES-GCM AEAD; nonce freshness; bit-flip tamper detection.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <span className="text-teal-400 font-bold">test_api.py (12 Tests)</span>
                    <p className="text-slate-400 font-sans text-[11px]">REST endpoints; multipart upload; wrong password 400; capacity 400.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <span className="text-blue-400 font-bold">test_analysis.py (6 Tests)</span>
                    <p className="text-slate-400 font-sans text-[11px]">MSE & PSNR mathematical fidelity; identical check; dimension mismatch.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <span className="text-amber-400 font-bold">test_security.py (7 Tests)</span>
                    <p className="text-slate-400 font-sans text-[11px]">Oversized uploads 413; extension spoofing; decompression bomb; error masking.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <span className="text-indigo-400 font-bold">test_health.py (2 Tests)</span>
                    <p className="text-slate-400 font-sans text-[11px]">FastAPI routing and health monitoring status.</p>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs flex items-center justify-between">
                    <span className="text-slate-400">Run backend tests:</span>
                    <code className="text-cyan-400 bg-slate-900 px-3 py-1 rounded-lg border border-slate-800">
                      python -m pytest tests/ -v
                    </code>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
