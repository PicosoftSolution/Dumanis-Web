import React, { useEffect, useMemo, useState } from 'react';
import {
  GraduationCap, Briefcase, Plus, Trash2, Save, CheckSquare, Square, Loader2, X, GitBranch,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const TYPES = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'radio', label: 'Single choice' },
  { value: 'checkbox', label: 'Multiple choice' },
  { value: 'dropdown', label: 'Dropdown' },
];
const CHOICE = ['radio', 'checkbox', 'dropdown'];
const EMPTY_Q = { label: '', type: 'text', required: false, options: ['', ''], showIf: { key: '', values: [] } };
const errMsg = (e) => e.response?.data?.message || e.message || 'Something went wrong';

export default function ExistingProjects() {
  const [surveys, setSurveys] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);

  const active = useMemo(() => surveys.find((s) => s._id === activeId), [surveys, activeId]);
  const replaceSurvey = (u) => setSurveys((ss) => ss.map((s) => (s._id === u._id ? u : s)));

  useEffect(() => {
    api.get('/existing-projects')
      .then((res) => {
        setSurveys(res.data || []);
        if (res.data?.[0]) setActiveId(res.data[0]._id);
      })
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-700" />
      </div>
    );

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Existing Projects</h1>
        <p className="text-gray-500 mt-1">Choose which questions appear in each survey. Fill surveys from New Entry.</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {surveys.map((s) => {
          const Icon = s.category === 'educational' ? GraduationCap : Briefcase;
          const on = s._id === activeId;
          return (
            <button
              key={s._id}
              onClick={() => setActiveId(s._id)}
              className={`text-left p-5 rounded-xl border-2 transition ${on ? 'border-blue-700 bg-blue-50' : 'border-gray-200 bg-white hover:border-blue-300'}`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${on ? 'bg-blue-700 text-white' : 'bg-gray-100 text-blue-900'}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{s.name}</p>
                  <p className="text-xs text-gray-500">{s.questions.filter((q) => q.isSelected).length} questions active</p>
                </div>
              </div>
              {s.description && <p className="text-sm text-gray-600 mt-3">{s.description}</p>}
            </button>
          );
        })}
      </div>

      {active && <ManageQuestions key={active._id} survey={active} onUpdate={replaceSurvey} />}
    </div>
  );
}

/* ─────────────── MANAGE QUESTIONS (select + add dynamic questions) ─────────────── */
function ManageQuestions({ survey, onUpdate }) {
  const [selected, setSelected] = useState(new Set(survey.questions.filter((q) => q.isSelected).map((q) => q._id)));
  const [showAdd, setShowAdd] = useState(false);
  const [newQ, setNewQ] = useState(EMPTY_Q);
  const [saving, setSaving] = useState(false);

  const byKey = useMemo(() => Object.fromEntries(survey.questions.map((q) => [q.key, q])), [survey]);
  const choiceQuestions = survey.questions.filter((q) => CHOICE.includes(q.type));
  const parentQ = byKey[newQ.showIf.key];

  const apply = (u) => {
    onUpdate(u);
    setSelected(new Set(u.questions.filter((q) => q.isSelected).map((q) => q._id)));
  };

  const toggle = (id) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const saveSelection = async () => {
    setSaving(true);
    try {
      const res = await api.put(`/existing-projects/${survey._id}/selection`, { selectedIds: [...selected] });
      apply(res.data);
      toast.success('Selection saved');
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const addQuestion = async () => {
    try {
      const body = {
        ...newQ,
        options: CHOICE.includes(newQ.type) ? newQ.options.filter((o) => o.trim()) : [],
        showIf: newQ.showIf.key ? newQ.showIf : null,
      };
      if (newQ.showIf.key && !newQ.showIf.values.length) return toast.error('Pick at least one answer for the condition');
      const res = await api.post(`/existing-projects/${survey._id}/questions`, body);
      apply(res.data);
      setNewQ(EMPTY_Q);
      setShowAdd(false);
      toast.success('Question added');
    } catch (e) { toast.error(errMsg(e)); }
  };

  const deleteQuestion = async (qid) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      const res = await api.delete(`/existing-projects/${survey._id}/questions/${qid}`);
      apply(res.data);
      toast.success('Question deleted');
    } catch (e) { toast.error(errMsg(e)); }
  };

  const input = 'w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 border-b border-gray-100">
        <p className="text-sm text-gray-500">Ticked questions appear in the survey.</p>
        <div className="flex gap-2">
          <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-blue-700 text-blue-700 hover:bg-blue-50">
            {showAdd ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />} {showAdd ? 'Cancel' : 'Add question'}
          </button>
          <button onClick={saveSelection} disabled={saving} className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-60">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save selection
          </button>
        </div>
      </div>

      {showAdd && (
        <div className="p-4 bg-gray-50 border-b border-gray-100 space-y-3">
          <input value={newQ.label} onChange={(e) => setNewQ({ ...newQ, label: e.target.value })} placeholder="Type your question" className={input} />
          <div className="flex flex-wrap gap-3 items-center">
            <select value={newQ.type} onChange={(e) => setNewQ({ ...newQ, type: e.target.value })} className="px-3 py-2 border border-gray-200 rounded-lg">
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={newQ.required} onChange={(e) => setNewQ({ ...newQ, required: e.target.checked })} /> Required
            </label>
          </div>

          {CHOICE.includes(newQ.type) && (
            <div className="space-y-2">
              {newQ.options.map((o, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={o} placeholder={`Option ${i + 1}`} className={input}
                    onChange={(e) => { const options = [...newQ.options]; options[i] = e.target.value; setNewQ({ ...newQ, options }); }}
                  />
                  {newQ.options.length > 2 && (
                    <button onClick={() => setNewQ({ ...newQ, options: newQ.options.filter((_, j) => j !== i) })} className="p-2 text-gray-400 hover:text-red-600" aria-label="Remove option">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              <button onClick={() => setNewQ({ ...newQ, options: [...newQ.options, ''] })} className="text-sm text-blue-700">+ Add option</button>
            </div>
          )}

          {/* DYNAMIC condition */}
          <div className="p-3 rounded-lg border border-blue-100 bg-white space-y-2">
            <p className="text-sm font-medium text-gray-700 flex items-center gap-1.5"><GitBranch className="w-4 h-4 text-blue-700" /> Show this question only when (optional)</p>
            <select
              value={newQ.showIf.key}
              onChange={(e) => setNewQ({ ...newQ, showIf: { key: e.target.value, values: [] } })}
              className={input}
            >
              <option value="">Always show</option>
              {choiceQuestions.map((q) => <option key={q.key} value={q.key}>{q.label}</option>)}
            </select>
            {parentQ && (
              <div className="flex flex-wrap gap-2">
                <span className="text-xs text-gray-500 w-full">…answer is any of:</span>
                {parentQ.options.map((o) => {
                  const on = newQ.showIf.values.includes(o);
                  return (
                    <button
                      key={o} type="button"
                      onClick={() => setNewQ({ ...newQ, showIf: { ...newQ.showIf, values: on ? newQ.showIf.values.filter((x) => x !== o) : [...newQ.showIf.values, o] } })}
                      className={`px-3 py-1 text-sm rounded-lg border ${on ? 'bg-blue-700 border-blue-700 text-white' : 'border-gray-200 text-gray-700'}`}
                    >
                      {o}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button onClick={addQuestion} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm hover:bg-blue-800">Add to {survey.name}</button>
        </div>
      )}

      <ul className="divide-y divide-gray-100">
        {survey.questions.map((q) => {
          const on = selected.has(q._id);
          const parent = q.showIf?.key ? byKey[q.showIf.key] : null;
          return (
            <li key={q._id} className={`flex items-start gap-3 p-4 hover:bg-gray-50 ${parent ? 'pl-10' : ''}`}>
              <button onClick={() => toggle(q._id)} className="mt-0.5 text-blue-700" aria-label={on ? 'Unselect' : 'Select'}>
                {on ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-gray-400" />}
              </button>
              <div className="flex-1 min-w-0 cursor-pointer" onClick={() => toggle(q._id)}>
                <p className={`text-sm ${on ? 'text-gray-900' : 'text-gray-400'}`}>
                  {q.label} {q.required && <span className="text-red-500">*</span>}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {TYPES.find((t) => t.value === q.type)?.label}
                  {!q.isDefault && ' · Custom'}
                </p>
                {parent && (
                  <p className="text-xs text-blue-700 mt-1 flex items-center gap-1">
                    <GitBranch className="w-3 h-3" /> Shows when “{parent.label}” = {q.showIf.values.join(' / ')}
                  </p>
                )}
              </div>
              {!q.isDefault && (
                <button onClick={() => deleteQuestion(q._id)} className="text-gray-400 hover:text-red-600" aria-label="Delete question">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}