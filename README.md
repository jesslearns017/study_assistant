# Study Session Assistant

An in-memory study companion that helps you generate structured notes and flashcards from your class materials. Everything is ephemeral—when you end your session, the app forgets everything.

## Features

- **Upload Resources**: PDFs, text files, Markdown, Jupyter notebooks (.ipynb), or URLs
- **AI-Powered Notes**: Generate structured notes with summaries, action items, key concepts, and resources
- **Flashcard Creation**: Auto-generate flashcards from your materials or create them manually
- **Study Mode**: Review flashcards with a flip-card interface
- **Export**: Download notes as Markdown, flashcards as CSV (Anki-compatible)
- **No Database**: All data lives in memory only—nothing persists after your session ends

## Tech Stack

- **Backend**: Python FastAPI
- **Frontend**: React + Vite + TailwindCSS
- **AI**: OpenAI API (you provide your own key)
- **Storage**: In-memory only (no database)

## Quick Start

### 1. Start the Backend

```bash
cd backend

# Create virtual environment (recommended)
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Run the server
python main.py
```

The backend will start at `http://localhost:8000`.

### 2. Start the Frontend

```bash
cd frontend

# Install dependencies
npm install

# Run dev server
npm run dev
```

The frontend will start at `http://localhost:3000`.

### 3. Use the App

1. Open `http://localhost:3000` in your browser
2. Click "Start Study Session"
3. Set your OpenAI API key (required for AI features)
4. Upload your class materials (PDFs, text, URLs, notebooks)
5. Generate notes and flashcards
6. Export what you want to keep
7. End session when done

## API Endpoints

### Sessions
- `POST /api/sessions` - Create a new session
- `GET /api/sessions/status` - Check session status
- `DELETE /api/sessions` - End session
- `POST /api/sessions/api-key` - Set OpenAI API key

### Resources
- `POST /api/resources/upload` - Upload a file
- `POST /api/resources/url` - Add content from URL
- `POST /api/resources/text` - Add raw text
- `GET /api/resources` - List all resources
- `GET /api/resources/{id}` - Get resource content
- `DELETE /api/resources/{id}` - Delete resource

### Notes
- `POST /api/notes/generate` - Generate notes from resources
- `GET /api/notes` - List all notes
- `GET /api/notes/{id}` - Get specific note
- `GET /api/notes/{id}/export` - Export note as Markdown

### Flashcards
- `POST /api/flashcards/generate` - Generate flashcards from resources
- `POST /api/flashcards` - Create single flashcard
- `GET /api/flashcards` - List all flashcards
- `PUT /api/flashcards/{id}` - Update flashcard
- `DELETE /api/flashcards/{id}` - Delete flashcard
- `GET /api/flashcards/export` - Export as CSV

## Note Structure

Generated notes follow this structure (based on your example):

```
- Date
- Category (course/subject)
- Professor
- Summary (2-3 sentences)
- Action Items (checklist)
- Overview (detailed narrative)
- Key Concepts (organized by topic)
- Resources (links, references)
```

## Privacy

- Your API key is stored only in memory for your session
- All uploaded content stays in server RAM
- Nothing is saved to disk or any database
- When you end your session (or the server restarts), everything is gone

## License

MIT
