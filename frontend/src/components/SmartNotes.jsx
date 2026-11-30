import { useState, useEffect, useRef, useCallback } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import "./SmartNotes.css";
const API_URL = "http://localhost:5000/api/notes";

const FOLDERS = ["Personal", "Work", "Study", "Ideas"];

function getToday() {
    const today = new Date();

    return [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");
}

function getPlainText(html = "") {
    const parser = new DOMParser();
    return parser.parseFromString(html, "text/html").body.textContent || "";
}

function getPreview(html = "") {
    return getPlainText(html).slice(0, 85) || "No additional text";
}

const modules = {
    toolbar: [
        [{ header: [1, 2, 3, false] }],
        ["bold", "italic", "underline", "strike"],
        [{ list: "ordered" }, { list: "bullet" }],
        ["blockquote", "link"],
        ["clean"]
    ]
};

function SmartNotes() {
    const [notes, setNotes] = useState([]);

    const [selectedNoteId, setSelectedNoteId] = useState(null);
    const [isNewNote, setIsNewNote] = useState(false);

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [selectedDate, setSelectedDate] = useState(getToday());
    const [folder, setFolder] = useState("Personal");
    const [isPinned, setIsPinned] = useState(false);

    const [activeFilter, setActiveFilter] = useState("All Notes");
    const [searchTerm, setSearchTerm] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const savingRef = useRef(false);

    // Fetch all saved notes.
    const fetchNotes = useCallback(async () => {
        try {
            const response = await fetch(API_URL);

            if (!response.ok) {
                throw new Error("Unable to load notes.");
            }

            const data = await response.json();
            setNotes(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotes();
    }, [fetchNotes]);

    // Create a fresh note draft.
    function handleNewNote() {
        setSelectedNoteId(null);
        setIsNewNote(true);

        setTitle("");
        setContent("");
        setSelectedDate(getToday());
        setFolder("Personal");
        setIsPinned(false);

        setIsDirty(false);
        setMessage("");
        setError("");
    }

    // Open an existing note.
    function handleOpenNote(note) {
        setSelectedNoteId(note._id);
        setIsNewNote(false);

        setTitle(note.title || "");
        setContent(note.content || "");
        setSelectedDate(note.date || getToday());
        setFolder(note.folder || "Personal");
        setIsPinned(Boolean(note.isPinned));

        setIsDirty(false);
        setMessage("");
        setError("");
    }

    // Create a new note in MongoDB.
    async function handleAddNote() {
        if (!title.trim() && !getPlainText(content).trim()) {
            setError("Please enter a title or some note content.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setMessage("");

            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: title.trim() || "Untitled Note",
                    content,
                    date: selectedDate,
                    folder,
                    isPinned
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to create note."
                );
            }

            const newNote = data.note;

            setSelectedNoteId(newNote._id);
            setIsNewNote(false);
            setIsDirty(false);
            setTitle(newNote.title);
            setContent(newNote.content);
            setFolder(newNote.folder);
            setIsPinned(newNote.isPinned);

            setMessage("Note added successfully!");

            await fetchNotes();

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    // Save changes to an existing note.
    const saveExistingNote = useCallback(async () => {
        if (
            !selectedNoteId ||
            !isDirty ||
            savingRef.current
        ) {
            return;
        }

        const noteId = selectedNoteId;

        const payload = {
            title: title.trim() || "Untitled Note",
            content,
            date: selectedDate,
            folder,
            isPinned
        };

        savingRef.current = true;
        setSaving(true);
        setMessage("Saving...");
        setError("");

        try {
            const response = await fetch(
                `${API_URL}/${noteId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update note."
                );
            }

            setNotes((previous) =>
                previous.map((note) =>
                    note._id === noteId ? data.note : note
                ).sort((a, b) => {
                    if (a.isPinned !== b.isPinned) {
                        return a.isPinned ? -1 : 1;
                    }

                    return new Date(b.updatedAt) - new Date(a.updatedAt);
                })
            );

            setIsDirty(false);
            setMessage("Changes saved successfully!");

        } catch (err) {
            setError(err.message);
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    }, [
        selectedNoteId,
        title,
        content,
        selectedDate,
        folder,
        isPinned,
        isDirty
    ]);

    // Automatically save edits to existing notes.
    useEffect(() => {
        if (!selectedNoteId || !isDirty) return;

        const timer = setTimeout(() => {
            saveExistingNote();
        }, 1200);

        return () => clearTimeout(timer);
    }, [
        selectedNoteId,
        title,
        content,
        selectedDate,
        folder,
        isPinned,
        isDirty,
        saveExistingNote
    ]);

    // Delete a note permanently.
    async function handleDeleteNote() {
        if (!selectedNoteId || saving) return;

        const confirmed = window.confirm(
            "This will permanently delete this note. Continue?"
        );

        if (!confirmed) return;

        try {
            setError("");

            const response = await fetch(
                `${API_URL}/${selectedNoteId}`,
                {
                    method: "DELETE"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to delete note."
                );
            }

            setNotes((previous) =>
                previous.filter(
                    (note) => note._id !== selectedNoteId
                )
            );

            handleNewNote();
            setMessage("Note permanently deleted.");

        } catch (err) {
            setError(err.message);
        }
    }

    // Pin or unpin the selected note.
    async function handleTogglePin() {
        if (!selectedNoteId || saving) return;

        try {
            setError("");

            const response = await fetch(
                `${API_URL}/${selectedNoteId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        isPinned: !isPinned
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update pin."
                );
            }

            setIsPinned(data.note.isPinned);

            setNotes((previous) =>
                previous.map((note) =>
                    note._id === selectedNoteId
                        ? data.note
                        : note
                ).sort((a, b) => {
                    if (a.isPinned !== b.isPinned) {
                        return a.isPinned ? -1 : 1;
                    }

                    return new Date(b.updatedAt) - new Date(a.updatedAt);
                })
            );

            setMessage(
                data.note.isPinned ? "Note pinned." : "Note unpinned."
            );

        } catch (err) {
            setError(err.message);
        }
    }

    // Filter notes by search, folder and pin status.
    const filteredNotes = notes.filter((note) => {
        const search = searchTerm.toLowerCase();

        const matchesSearch =
            (note.title || "").toLowerCase().includes(search) ||
            getPlainText(note.content).toLowerCase().includes(search);

        const matchesFilter =
            activeFilter === "All Notes" ||
            (activeFilter === "Pinned" && note.isPinned) ||
            note.folder === activeFilter;

        return matchesSearch && matchesFilter;
    });

    function markDirty() {
        setIsDirty(true);
        setMessage("");
        setError("");
    }

    return (
        <div className="notes-workspace">

            {/* LEFT SIDEBAR */}
            <aside className="notes-sidebar">

                <div className="notes-sidebar-brand">
                    <div className="notes-logo">C</div>
                    <h3>ChronosNote</h3>
                </div>

                <button
                    className="new-note-button"
                    onClick={handleNewNote}
                >
                    <span>＋</span> New Note
                </button>

                <nav className="notes-sidebar-nav">

                    <button
                        className={activeFilter === "All Notes" ? "selected" : ""}
                        onClick={() => setActiveFilter("All Notes")}
                    >
                        <span>▤</span> All Notes
                        <small>{notes.length}</small>
                    </button>

                    <button
                        className={activeFilter === "Pinned" ? "selected" : ""}
                        onClick={() => setActiveFilter("Pinned")}
                    >
                        <span>📌</span> Pinned
                    </button>

                </nav>

                <div className="notes-folders">

                    <p>FOLDERS</p>

                    {FOLDERS.map((item) => (
                        <button
                            key={item}
                            className={activeFilter === item ? "selected" : ""}
                            onClick={() => setActiveFilter(item)}
                        >
                            <span>📁</span> {item}
                            <small>
                                {notes.filter(
                                    (note) => note.folder === item
                                ).length}
                            </small>
                        </button>
                    ))}

                </div>

            </aside>

            {/* MIDDLE NOTES LIST */}
            <section className="notes-list-panel">

                <div className="notes-list-header">
                    <h2>
                        {activeFilter}
                    </h2>

                    <span>{filteredNotes.length} notes</span>
                </div>

                <div className="notes-search-box">
                    <span>⌕</span>
                    <input
                        type="text"
                        placeholder="Search notes..."
                        value={searchTerm}
                        onChange={(e) =>
                            setSearchTerm(e.target.value)
                        }
                    />
                </div>

                <div className="notes-list">

                    {loading ? (
                        <p className="notes-empty">Loading notes...</p>
                    ) : filteredNotes.length === 0 ? (
                        <div className="notes-empty">
                            <span>📝</span>
                            <p>No notes found.</p>
                            <small>Create a new note to get started.</small>
                        </div>
                    ) : (
                        filteredNotes.map((note) => (
                            <button
                                key={note._id}
                                className={
                                    selectedNoteId === note._id
                                        ? "note-list-card active"
                                        : "note-list-card"
                                }
                                onClick={() => handleOpenNote(note)}
                            >
                                <div className="note-card-heading">
                                    <strong>{note.title}</strong>
                                    {note.isPinned && <span>📌</span>}
                                </div>

                                <p>{getPreview(note.content)}</p>

                                <div className="note-card-footer">
                                    <span>
                                        {note.date}
                                    </span>
                                    <span>{note.folder}</span>
                                </div>
                            </button>
                        ))
                    )}

                </div>
            </section>

            {/* RIGHT EDITOR */}
            <main className="notes-editor-panel">

                {selectedNoteId || isNewNote ? (
                    <>
                        <div className="notes-editor-topbar">

                            <div className="editor-save-status">
                                {saving
                                    ? "Saving..."
                                    : isDirty
                                        ? "Unsaved changes"
                                        : selectedNoteId
                                            ? "All changes saved"
                                            : "New note"}
                            </div>

                            <div className="editor-top-actions">

                                {selectedNoteId && (
                                    <>
                                        <button
                                            onClick={handleTogglePin}
                                            disabled={saving}
                                        >
                                            {isPinned ? "📌 Unpin" : "📌 Pin"}
                                        </button>

                                        <button
                                            className="delete-note-button"
                                            onClick={handleDeleteNote}
                                            disabled={saving}
                                        >
                                            Delete
                                        </button>
                                    </>
                                )}

                            </div>

                        </div>

                        <div className="notes-editor-content">

                            <input
                                className="editor-note-title"
                                type="text"
                                placeholder="Untitled Note"
                                value={title}
                                onChange={(e) => {
                                    setTitle(e.target.value);
                                    markDirty();
                                }}
                            />

                            <div className="editor-note-details">

                                <label>
                                    Date
                                    <input
                                        type="date"
                                        value={selectedDate}
                                        onChange={(e) => {
                                            setSelectedDate(e.target.value);
                                            markDirty();
                                        }}
                                    />
                                </label>

                                <label>
                                    Folder
                                    <select
                                        value={folder}
                                        onChange={(e) => {
                                            setFolder(e.target.value);
                                            markDirty();
                                        }}
                                    >
                                        {FOLDERS.map((item) => (
                                            <option key={item} value={item}>
                                                {item}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                            </div>

                            <div className="notes-quill-editor">
                                <ReactQuill
                                    theme="snow"
                                    value={content}
                                    onChange={(value) => {
                                        setContent(value);
                                        markDirty();
                                    }}
                                    modules={modules}
                                    placeholder="Start writing your note..."
                                />
                            </div>

                            {error && (
                                <p className="notes-error">{error}</p>
                            )}

                            {message && (
                                <p className="notes-message">{message}</p>
                            )}

                            <div className="editor-bottom-actions">

                                {isNewNote ? (
                                    <button
                                        className="add-note-button"
                                        onClick={handleAddNote}
                                        disabled={saving}
                                    >
                                        {saving ? "Adding..." : "Add Note"}
                                    </button>
                                ) : (
                                    <button
                                        className="save-note-button"
                                        onClick={saveExistingNote}
                                        disabled={!isDirty || saving}
                                    >
                                        {saving ? "Saving..." : "Save Changes"}
                                    </button>
                                )}

                            </div>

                        </div>
                    </>
                ) : (
                    <div className="notes-welcome">

                        <div className="welcome-icon">📝</div>

                        <h2>Your Notes Workspace</h2>

                        <p>
                            Select a note from the list or create a new one
                            to get started.
                        </p>

                        <button
                            className="new-note-button"
                            onClick={handleNewNote}
                        >
                            ＋ Create New Note
                        </button>

                    </div>
                )}

            </main>

        </div>
    );
}

export default SmartNotes;
