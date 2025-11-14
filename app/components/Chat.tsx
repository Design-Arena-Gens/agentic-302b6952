"use client";

import { useEffect, useMemo, useRef, useState } from 'react';

type Message = { role: 'user' | 'assistant'; content: string; time?: string };

type Language = 'en' | 'af';

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    content: 'Welcome! I am the digital assistant for De Jongh?s Panelbeating Centre. How can I help today? (Quotes, bookings, services, or job updates)'
  }]);
  const [input, setInput] = useState('');
  const [lang, setLang] = useState<Language>('en');
  const [isSending, setIsSending] = useState(false);
  const [previews, setPreviews] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement|null>(null);
  const scrollerRef = useRef<HTMLDivElement|null>(null);

  const placeholder = useMemo(() => lang === 'en' ? 'Type your message?' : 'Tik jou boodskap?', [lang]);

  useEffect(() => {
    scrollerRef.current?.lastElementChild?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function send(files?: FileList | null) {
    const userText = input.trim();
    if (!userText && (!files || files.length === 0)) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newMessages: Message[] = [];
    if (userText) newMessages.push({ role: 'user', content: userText, time });

    let uploadedMeta: { name: string; size: number; type: string }[] = [];
    if (files && files.length > 0) {
      const fd = new FormData();
      Array.from(files).forEach(f => fd.append('files', f));
      try {
        const res = await fetch('/api/upload', { method: 'POST', body: fd });
        if (res.ok) {
          const data = await res.json();
          uploadedMeta = data.files ?? [];
          const urls = await Promise.all(Array.from(files).map(f => toPreviewUrl(f)));
          setPreviews(prev => [...prev, ...urls]);
        }
      } catch (e) {
        // ignore preview failure
      }
    }

    setMessages(prev => [...prev, ...newMessages]);
    setInput('');
    fileRef.current && (fileRef.current.value = '');
    setIsSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, ...newMessages], language: lang, uploads: uploadedMeta })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: lang === 'en' ? 'Sorry, something went wrong. Please try again.' : 'Jammer, iets het verkeerd geloop. Probeer weer asb.' }]);
    } finally {
      setIsSending(false);
    }
  }

  function toPreviewUrl(file: File): Promise<string> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
  }

  function onUploadClick() {
    fileRef.current?.click();
  }

  return (
    <div className="card">
      <div className="toolbar">
        <div className="badge"><span className="dot"/> Live assistant</div>
        <div className="lang">
          <span>Language:</span>
          <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>English</button>
          <button className={lang === 'af' ? 'active' : ''} onClick={() => setLang('af')}>Afrikaans</button>
        </div>
      </div>

      <div className="chat">
        <div className="messages" ref={scrollerRef}>
          {messages.map((m, i) => (
            <div className={`message ${m.role}`} key={i}>
              <div className="bubble">
                <div>{m.content}</div>
                {m.time && <div className="meta">{m.time}</div>}
              </div>
            </div>
          ))}
        </div>

        {previews.length > 0 && (
          <div className="uploadPreview">
            {previews.map((src, i) => <img key={i} src={src} alt="upload preview" />)}
          </div>
        )}

        <div className="inputRow">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            type="text"
            placeholder={placeholder}
            onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
          />
          <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={e => send(e.target.files)} />
          <button className="secondary" onClick={onUploadClick}>{lang === 'en' ? 'Add photos' : 'Voeg foto?s by'}</button>
          <button onClick={() => send()} disabled={isSending}>{isSending ? (lang === 'en' ? 'Sending?' : 'Stuur?') : (lang === 'en' ? 'Send' : 'Stuur')}</button>
        </div>
      </div>

      <div className="faqs">
        <div className="faq">
          <h4>Services</h4>
          <p>Panel beating, spray painting, dent removal, chassis straightening, rust repair, polishing.</p>
        </div>
        <div className="faq">
          <h4>Insurance claims</h4>
          <p>We assist with assessments, photos, and quotes; we work with major insurers.</p>
        </div>
        <div className="faq">
          <h4>Turnaround</h4>
          <p>Minor dents: 1?3 days. Collision repairs: typically 5?15 working days.</p>
        </div>
      </div>
    </div>
  );
}
