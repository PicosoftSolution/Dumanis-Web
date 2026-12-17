import React, { useEffect, useMemo, useState } from 'react';
import { GraduationCap, Briefcase, CheckSquare, Square, Loader2, Send, MapPin, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { queueSubmission } from '../../utils/offlineSync'; // mee existing offline sync

const CACHE_KEY = 'existingSurveysCache';
const safeKey = (label) => label.replace(/\./g, '').replace(/^\$/, '').trim();

const errMsg = (e) => e.response?.data?.message || e.message || 'Something went wrong';

// Answers batti ae questions kanipinchalo (backend lo kuda same logic undi)
function getVisible(questions, answers) {
  const selected = questions.filter((q) => q.isSelected);
  const byKey = Object.fromEntries(selected.map((q) => [q.key, q]));
  const memo = {};
  const isVisible = (q) => {
    if (memo[q.key] !== undefined) return memo[q.key];
    memo[q.key] = false;
    let ok = true;
    if (q.showIf?.key) {
      const parent = byKey[q.showIf.key];
      const a = answers[q.showIf.key];
      const list = Array.isArray(a) ? a : a ? [a] : [];
      ok = !!parent && isVisible(parent) && list.some((v) => q.showIf.values.includes(v));
    }
    return (memo[q.key] = ok);
  };
  return selected.filter(isVisible);
}

// New Entry page lo pettandi: <SurveyEntry />
export default function SurveyEntry({ onOpenChange, onOffline }) {
  const [surveys, setSurveys] = useState([]);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);

  // Survey open ayinappudu EntryPage lo projects list hide cheyyadaniki
  useEffect(() => { onOpenChange?.(!!active); }, [active]);

  useEffect(() => {
    const fromCache = () => {
      try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '[]'); } catch { return []; }
    };
    if (!navigator.onLine) {
      setSurveys(fromCache());
      setLoading(false);
      return;
    }
    api.get('/existing-projects')
      .then((res) => {
        setSurveys(res.data || []);
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(res.data || [])); } catch {}
      })
      .catch((e) => {
        const cached = fromCache();
        if (cached.length) setSurveys(cached); // offline lo kuda pani chestundi
        else toast.error(errMsg(e));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-blue-700" /></div>;
  if (!surveys.length) return null;

  if (active)
    return (
      <div className="space-y-4">
        <button onClick={() => setActive(null)} className="flex items-center gap-1.5 text-sm text-blue-700 hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to surveys
        </button>
        <FillSurvey key={active._id} survey={active} onDone={() => setActive(null)} onOffline={onOffline} />
      </div>
    );

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-gray-800">Quick surveys</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        {surveys.map((s) => {
          const Icon = s.category === 'educational' ? GraduationCap : Briefcase;
          return (
            <button
              key={s._id}
              onClick={() => setActive(s)}
              className="text-left p-5 rounded-xl border-2 border-gray-200 bg-white hover:border-blue-400 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-blue-700 text-white flex items-center justify-center"><Icon className="w-6 h-6" /></div>
                <div>
                  <p className="font-semibold text-gray-900">{s.name}</p>
                  <p className="text-xs text-gray-500">{s.description}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ─────────────── FILL SURVEY (dynamic form + submit) ─────────────── */
function FillSurvey({ survey, onDone, onOffline }) {
  const [answers, setAnswers] = useState({});
  const [location, setLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const visible = useMemo(() => getVisible(survey.questions, answers), [survey, answers]);

  const captureLocation = () => {
    if (!navigator.geolocation) return toast.error('Location not supported on this device');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: +pos.coords.latitude.toFixed(6), lon: +pos.coords.longitude.toFixed(6) });
        setLocating(false);
      },
      () => {
        toast.error('Could not get location');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  useEffect(() => { captureLocation(); }, []); // open chesinappude location try chestundi

  const setAnswer = (key, value) => setAnswers((a) => ({ ...a, [key]: value }));
  const toggleMulti = (key, opt) =>
    setAnswers((a) => {
      const cur = Array.isArray(a[key]) ? a[key] : [];
      return { ...a, [key]: cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt] };
    });

  const submit = async () => {
    const missing = visible.find((q) => {
      const v = answers[q.key];
      return q.required && (v === undefined || v === '' || (Array.isArray(v) && !v.length));
    });
    if (missing) return toast.error(`Please answer: ${missing.label}`);

    // Kanipinchina questions answers matrame save (hidden vi skip)
    const data = {};
    visible.forEach((q) => {
      const v = answers[q.key];
      if (v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)) data[safeKey(q.label)] = v;
    });
    if (!survey.linkedProject) return toast.error('Survey not ready. Please restart the server once.');

    // Mee existing submissions format -> All Entries lo "Educational Survey" ga kanipistundi
    const payload = {
      project: survey.linkedProject,
      formType: survey.name.slice(0, 40),
      data,
      location: location || undefined,
    };

    const saveOffline = () => {
      try {
        queueSubmission(payload);
        onOffline?.(); // EntryPage lo pending count update
        toast.success('No internet — saved offline. It will sync automatically.');
        setAnswers({});
        onDone?.();
      } catch {
        toast.error("Couldn't save offline. Please try again.");
      }
    };

    setSubmitting(true);
    try {
      if (!navigator.onLine) return saveOffline();
      await api.post('/submissions', payload);
      toast.success('Survey submitted! You can see it in All Entries.');
      setAnswers({});
      onDone?.();
    } catch (e) {
      if (!e.response) saveOffline(); // network problem
      else toast.error(errMsg(e));
    } finally {
      setSubmitting(false);
    }
  };

  const input = 'w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm max-w-3xl">
      <div className="p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{survey.name}</h2>
          <p className="text-xs text-gray-500">Answer the first questions — the rest appear based on your answers.</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
          <div className="flex items-center gap-2">
            <span className="flex-1 text-sm text-gray-600 truncate flex items-center gap-1">
              <MapPin className="w-4 h-4 text-red-500 shrink-0" />
              {locating ? 'Getting location…' : location ? `${location.lat}, ${location.lon}` : 'Not captured'}
            </span>
            <button onClick={captureLocation} disabled={locating} className="px-3 py-2 text-xs rounded-lg border border-gray-200 hover:bg-gray-50">
              {location ? 'Refresh' : 'Capture'}
            </button>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {visible.map((q, i) => (
          <div key={q.key} className={q.showIf?.key ? 'pl-4 border-l-2 border-blue-200' : ''}>
            <label className="block text-sm font-medium text-gray-800 mb-1.5">
              {i + 1}. {q.label} {q.required && <span className="text-red-500">*</span>}
            </label>

            {q.type === 'textarea' && (
              <textarea rows={3} className={input} value={answers[q.key] || ''} onChange={(e) => setAnswer(q.key, e.target.value)} />
            )}
            {['text', 'number', 'date'].includes(q.type) && (
              <input type={q.type} className={input} value={answers[q.key] ?? ''} onChange={(e) => setAnswer(q.key, e.target.value)} />
            )}
            {q.type === 'dropdown' && (
              <select className={input} value={answers[q.key] || ''} onChange={(e) => setAnswer(q.key, e.target.value)}>
                <option value="">Select…</option>
                {q.options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            )}
            {q.type === 'radio' && (
              <div className="flex flex-wrap gap-2">
                {q.options.map((o) => (
                  <button
                    key={o} type="button" onClick={() => setAnswer(q.key, o)}
                    className={`px-3 py-1.5 text-sm rounded-lg border ${answers[q.key] === o ? 'bg-blue-700 border-blue-700 text-white' : 'border-gray-200 text-gray-700 hover:border-blue-300'}`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}
            {q.type === 'checkbox' && (
              <div className="flex flex-wrap gap-2">
                {q.options.map((o) => {
                  const on = (answers[q.key] || []).includes(o);
                  return (
                    <button
                      key={o} type="button" onClick={() => toggleMulti(q.key, o)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border ${on ? 'bg-blue-50 border-blue-700 text-blue-800' : 'border-gray-200 text-gray-700 hover:border-blue-300'}`}
                    >
                      {on ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-gray-400" />} {o}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-5 border-t border-gray-100 flex justify-end">
        <button
          onClick={submit} disabled={submitting}
          className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 text-white font-medium hover:bg-blue-800 disabled:opacity-60"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Submit
        </button>
      </div>
    </div>
  );
}