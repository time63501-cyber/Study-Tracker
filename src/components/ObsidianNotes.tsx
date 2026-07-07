import React, { useState, useEffect } from 'react';
import { ObsidianNote } from '../types';
import { getNotes, saveNote, deleteNote } from '../lib/store';
import { 
  Plus, Search, Tag, Link as LinkIcon, Trash2, Save, FileText, 
  ChevronRight, Calendar, AlertCircle, Sparkles, CornerDownRight
} from 'lucide-react';
import { motion } from 'motion/react';

export default function ObsidianNotes() {
  const [notes, setNotes] = useState<ObsidianNote[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Active form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    async function loadData() {
      const data = await getNotes();
      setNotes(data);
      if (data.length > 0 && !selectedNoteId) {
        setSelectedNoteId(data[0].id);
      }
    }
    loadData();
  }, []);

  const activeNote = notes.find(n => n.id === selectedNoteId) || null;

  useEffect(() => {
    if (activeNote) {
      setTitle(activeNote.title);
      setContent(activeNote.content);
      setTagInput(activeNote.tags.join(', '));
      setIsEditing(false);
    }
  }, [selectedNoteId, notes]);

  const handleSave = async () => {
    if (!title.trim()) return;

    // Parse tags from input (comma-separated)
    const tagsArray = tagInput
      .split(',')
      .map(t => t.trim().toLowerCase())
      .filter(t => t.length > 0);

    const noteId = activeNote ? activeNote.id : `note-${Date.now()}`;
    const newNote: ObsidianNote = {
      id: noteId,
      title: title.trim(),
      content: content,
      tags: tagsArray,
      backlinks: activeNote ? activeNote.backlinks : [],
      created_at: activeNote ? activeNote.created_at : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Calculate/update backlinks and links for other notes
    // Scan all notes to see which ones link to this title, and which ones this note links to
    const updatedNotes = notes.map(n => {
      if (n.id === noteId) return newNote;
      return n;
    });

    await saveNote(newNote);
    
    // Refresh notes list
    const freshNotes = await getNotes();
    setNotes(freshNotes);
    setSelectedNoteId(noteId);
    setIsEditing(false);
  };

  const handleCreateNew = () => {
    setSelectedNoteId(null);
    setTitle('Untitled Note');
    setContent('# New Note\n\nStart writing in obsidian markdown format. Use [[Note Title]] to link notes together.');
    setTagInput('');
    setIsEditing(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this Obsidian note? All internal wiki-links to this note will be orphaned.')) {
      await deleteNote(id);
      const freshNotes = await getNotes();
      setNotes(freshNotes);
      if (freshNotes.length > 0) {
        setSelectedNoteId(freshNotes[0].id);
      } else {
        setSelectedNoteId(null);
      }
    }
  };

  // Helper: Get list of tags
  const allTags = Array.from(new Set(notes.flatMap(n => n.tags)));

  // Filter notes
  const filteredNotes = notes.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          n.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTag = !selectedTag || n.tags.includes(selectedTag);
    return matchesSearch && matchesTag;
  });

  // Simple custom Markdown parser with Wiki Link support [[Note Title]]
  const renderMarkdown = (text: string) => {
    if (!text) return null;

    // 1. Split content by lines
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      // Headers
      if (line.startsWith('# ')) {
        return <h1 key={idx} className="text-2xl font-bold text-neutral-100 border-b border-neutral-850 pb-2 mt-6 mb-4">{line.replace('# ', '')}</h1>;
      }
      if (line.startsWith('## ')) {
        return <h2 key={idx} className="text-xl font-semibold text-neutral-200 mt-5 mb-3">{line.replace('## ', '')}</h2>;
      }
      if (line.startsWith('### ')) {
        return <h3 key={idx} className="text-lg font-medium text-neutral-300 mt-4 mb-2">{line.replace('### ', '')}</h3>;
      }
      // Lists
      if (line.trim().startsWith('- ')) {
        return (
          <ul key={idx} className="list-disc list-inside ml-4 text-sm text-neutral-300 space-y-1 my-1">
            <li>{parseInlineFormatting(line.trim().replace('- ', ''))}</li>
          </ul>
        );
      }
      if (line.trim().startsWith('* ')) {
        return (
          <ul key={idx} className="list-disc list-inside ml-4 text-sm text-neutral-300 space-y-1 my-1">
            <li>{parseInlineFormatting(line.trim().replace('* ', ''))}</li>
          </ul>
        );
      }
      // Empty line
      if (!line.trim()) {
        return <div key={idx} className="h-2"></div>;
      }

      // Normal paragraph
      return <p key={idx} className="text-sm text-neutral-300 leading-relaxed mb-3">{parseInlineFormatting(line)}</p>;
    });
  };

  // Helper: Parses bold **, italic *, and wiki links [[Note Title]] inside a line
  const parseInlineFormatting = (text: string) => {
    // Regex for wiki links [[Title]]
    const parts: React.ReactNode[] = [];
    let currentIdx = 0;
    const wikiRegex = /\[\[(.*?)\]\]/g;
    let match;

    while ((match = wikiRegex.exec(text)) !== null) {
      const matchIndex = match.index;
      const fullMatch = match[0];
      const linkTitle = match[1];

      // Add text before match
      if (matchIndex > currentIdx) {
        parts.push(parseBoldItalic(text.slice(currentIdx, matchIndex)));
      }

      // Add wiki link element
      const targetNote = notes.find(n => n.title.toLowerCase() === linkTitle.toLowerCase());
      
      if (targetNote) {
        parts.push(
          <button
            key={matchIndex}
            onClick={() => setSelectedNoteId(targetNote.id)}
            className="text-cyan-400 hover:text-cyan-300 underline decoration-cyan-500/30 font-semibold cursor-pointer transition-colors bg-cyan-950/20 border border-cyan-900/30 px-2 py-0.5 rounded-md text-xs inline-flex items-center gap-1"
          >
            <LinkIcon size={10} className="text-cyan-500" />
            {linkTitle}
          </button>
        );
      } else {
        // Offer to create new note
        parts.push(
          <button
            key={matchIndex}
            onClick={() => createNoteWithTitle(linkTitle)}
            className="text-amber-400 hover:text-amber-300 italic font-medium cursor-pointer bg-amber-950/20 border border-amber-900/30 px-2 py-0.5 rounded-md text-xs inline-flex items-center gap-1"
            title="Note does not exist. Click to create it!"
          >
            <Plus size={10} className="text-amber-500" />
            {linkTitle} (create)
          </button>
        );
      }

      currentIdx = matchIndex + fullMatch.length;
    }

    if (currentIdx < text.length) {
      parts.push(parseBoldItalic(text.slice(currentIdx)));
    }

    return parts.length > 0 ? parts : text;
  };

  const parseBoldItalic = (text: string): React.ReactNode => {
    // Handle very basic bold formatting
    if (text.includes('**')) {
      const parts = text.split('**');
      return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-bold text-neutral-100">{part}</strong> : part);
    }
    return text;
  };

  const createNoteWithTitle = async (newTitle: string) => {
    const noteId = `note-${Date.now()}`;
    const newNote: ObsidianNote = {
      id: noteId,
      title: newTitle,
      content: `# ${newTitle}\n\nAuto-created from wiki-link. Write some study logs here.`,
      tags: [],
      backlinks: activeNote ? [activeNote.id] : [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await saveNote(newNote);
    const freshNotes = await getNotes();
    setNotes(freshNotes);
    setSelectedNoteId(noteId);
    setIsEditing(true);
  };

  // Find backlinks (notes that contain [[Current Note Title]])
  const getBacklinks = () => {
    if (!activeNote) return [];
    return notes.filter(n => {
      if (n.id === activeNote.id) return false;
      const regex = new RegExp(`\\[\\[${escapeRegex(activeNote.title)}\\]\\]`, 'i');
      return regex.test(n.content);
    });
  };

  const escapeRegex = (string: string) => {
    return string.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
  };

  const backlinks = getBacklinks();

  return (
    <div id="obsidian-notes-page" className="flex flex-col md:flex-row bg-neutral-900/50 border border-neutral-850 rounded-3xl overflow-hidden min-h-[75vh] font-sans">
      
      {/* Sidebar Section */}
      <div className="w-full md:w-80 bg-neutral-900 border-b md:border-b-0 md:border-r border-neutral-850 p-5 flex flex-col space-y-4">
        
        {/* Sidebar Header & Create Note */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Sparkles size={16} className="text-cyan-400" />
            <h3 className="font-bold text-neutral-200">Vault Notes</h3>
          </div>
          <button
            onClick={handleCreateNew}
            className="p-1.5 bg-cyan-500 hover:bg-cyan-600 text-neutral-950 rounded-xl transition-colors cursor-pointer shadow-md shadow-cyan-500/15 font-bold"
            title="Create obsidian note"
          >
            <Plus size={16} />
          </button>
        </div>

        {/* Search Notes */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 w-3.5 h-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search vault..."
            className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none"
          />
        </div>

        {/* Tag Filters list */}
        {allTags.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[10px] text-neutral-500 uppercase tracking-widest font-bold">Tags</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setSelectedTag(null)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                  !selectedTag 
                    ? 'bg-cyan-500 text-neutral-950 font-bold shadow-md shadow-cyan-500/10' 
                    : 'bg-neutral-950 border border-neutral-850 text-neutral-400 hover:bg-neutral-850 hover:text-neutral-200'
                }`}
              >
                All
              </button>
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                    selectedTag === tag 
                      ? 'bg-cyan-500 text-neutral-950 font-bold shadow-md shadow-cyan-500/10' 
                      : 'bg-neutral-950 border border-neutral-850 text-neutral-400 hover:bg-neutral-850 hover:text-neutral-200'
                  }`}
                >
                  <Tag size={8} />
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        <hr className="border-neutral-850" />

        {/* Notes list */}
        <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[40vh] md:max-h-none">
          <span className="text-[10px] text-neutral-500 uppercase tracking-widest font-bold block mb-1">Documents</span>
          {filteredNotes.length === 0 ? (
            <p className="text-xs italic text-neutral-500">No notes found.</p>
          ) : (
            filteredNotes.map(n => (
              <button
                key={n.id}
                onClick={() => {
                  setSelectedNoteId(n.id);
                  setIsEditing(false);
                }}
                className={`w-full p-3 rounded-xl text-left transition-all flex items-center justify-between group cursor-pointer border ${
                  selectedNoteId === n.id 
                    ? 'bg-neutral-950 border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.03)]' 
                    : 'bg-transparent border-transparent hover:bg-neutral-850'
                }`}
              >
                <div className="space-y-1 truncate pr-2">
                  <span className={`text-xs font-bold block truncate ${
                    selectedNoteId === n.id ? 'text-cyan-400' : 'text-neutral-200 group-hover:text-neutral-100'
                  }`}>
                    {n.title}
                  </span>
                  <span className="text-[10px] text-neutral-500 font-mono block">
                    {n.updated_at.split('T')[0]}
                  </span>
                </div>
                <ChevronRight size={14} className={`shrink-0 transition-colors ${
                  selectedNoteId === n.id ? 'text-cyan-500' : 'text-neutral-600 group-hover:text-neutral-400'
                }`} />
              </button>
            ))
          )}
        </div>
      </div>

      {/* Editor & View Section */}
      <div className="flex-1 p-6 md:p-8 flex flex-col space-y-6">
        
        {/* Editor controls */}
        <div className="flex items-center justify-between border-b border-neutral-850 pb-5">
          {isEditing ? (
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-xl font-bold bg-neutral-950 px-3 py-1.5 border border-neutral-800 rounded-xl text-neutral-100 focus:outline-none focus:border-neutral-600 max-w-sm"
              placeholder="Note Title"
            />
          ) : (
            <h2 className="text-xl font-bold text-neutral-100 flex items-center gap-2">
              <FileText className="text-neutral-500 w-5 h-5" />
              {activeNote ? activeNote.title : 'No note selected'}
            </h2>
          )}

          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <button
                  onClick={handleSave}
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-neutral-950 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors shadow-md shadow-cyan-500/10"
                >
                  <Save size={14} />
                  Save Note
                </button>
                {activeNote && (
                  <button
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 bg-neutral-800 hover:bg-neutral-750 text-neutral-300 text-xs font-semibold rounded-xl cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                )}
              </>
            ) : (
              activeNote && (
                <>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-4 py-2 bg-neutral-850 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 text-xs font-semibold rounded-xl cursor-pointer transition-colors"
                  >
                    Edit Markdown
                  </button>
                  <button
                    onClick={() => handleDelete(activeNote.id)}
                    className="p-2 hover:bg-red-950/20 text-neutral-500 hover:text-red-400 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 size={16} />
                  </button>
                </>
              )
            )}
          </div>
        </div>

        {/* Editor or Markdown View Body */}
        <div className="flex-1">
          {isEditing ? (
            <div className="space-y-4 h-full flex flex-col">
              {/* Content textarea */}
              <div className="flex-1">
                <label className="block text-[10px] text-neutral-500 uppercase tracking-widest font-bold mb-1.5">Note Content (Markdown)</label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full h-80 px-4 py-3 bg-neutral-950 border border-neutral-850 rounded-2xl text-sm font-mono focus:outline-none focus:border-neutral-600 text-neutral-200 resize-y"
                  placeholder="# Enter your thoughts here&#10;&#10;Use active recall. Link other files with [[Ind AS 115 Core Principles]]"
                ></textarea>
              </div>

              {/* Tags Input */}
              <div>
                <label className="block text-[10px] text-neutral-500 uppercase tracking-widest font-bold mb-1.5">Tags (Comma-separated)</label>
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-850 rounded-xl text-xs focus:outline-none focus:border-neutral-600 text-neutral-100"
                  placeholder="ca, strategy, accounting"
                />
              </div>
            </div>
          ) : activeNote ? (
            <div className="space-y-8">
              {/* Rendered content */}
              <div className="prose prose-invert max-w-none text-neutral-300">
                {renderMarkdown(activeNote.content)}
              </div>

              {/* Tags metadata */}
              {activeNote.tags.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <Tag size={12} className="text-cyan-500" />
                  <div className="flex gap-1.5">
                    {activeNote.tags.map(tag => (
                      <span key={tag} className="text-[10px] bg-cyan-950/30 text-cyan-400 border border-cyan-900/30 px-2 py-0.5 rounded-md font-semibold">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Backlinks panel (The Obsidian Special!) */}
              <div className="mt-12 pt-6 border-t border-neutral-850">
                <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5 mb-3">
                  <LinkIcon size={12} className="text-cyan-500" />
                  Backlinks ({backlinks.length})
                </h4>

                {backlinks.length === 0 ? (
                  <p className="text-xs text-neutral-500 italic">No notes refer to this document yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {backlinks.map(note => (
                      <button
                        key={note.id}
                        onClick={() => setSelectedNoteId(note.id)}
                        className="p-3 bg-neutral-900 hover:bg-neutral-900 hover:border-cyan-500/25 rounded-xl border border-neutral-850 text-left cursor-pointer transition-all flex items-start gap-2.5 group hover:shadow-[0_0_15px_rgba(6,182,212,0.02)]"
                      >
                        <CornerDownRight size={14} className="text-cyan-500 mt-0.5 group-hover:text-cyan-400 transition-colors" />
                        <div>
                          <span className="text-xs font-bold text-neutral-200 group-hover:text-cyan-400 transition-colors block">{note.title}</span>
                          <span className="text-[10px] text-neutral-500 block truncate max-w-xs">{note.content.substring(0, 80)}...</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-neutral-400">
              <AlertCircle className="w-10 h-10 text-neutral-600 mb-2" />
              <p className="text-sm font-semibold text-neutral-300">No active documents</p>
              <p className="text-xs text-neutral-500">Select a note from the sidebar or click create above to begin writing.</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
