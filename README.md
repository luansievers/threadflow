# ThreadFlow

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)

Visual AI chat with non-linear conversation branching. Unlike traditional chats, each message is a node on an infinite canvas, allowing you to create branches from any AI response to explore different reasoning paths.

![ThreadFlow Demo](docs/images/main-demo.png)

## Features

- **Visual Canvas** - Infinite canvas powered by React Flow for exploring conversations spatially
- **Conversation Branching** - Create branches from any AI response to explore alternative paths
- **Tags System** - Organize nodes with colored tags (Promising, Dead end, Needs review, etc.)
- **Multiple AI Providers** - Support for OpenAI (GPT-4o, GPT-4 Turbo) and Anthropic (Claude 3.5 Sonnet, Claude 3 Opus)
- **Local Storage** - All data stored locally in IndexedDB, no server required
- **Import/Export** - Backup and share conversations with JSON export
- **Dark Mode** - Full dark theme support
- **Keyboard Shortcuts** - Fast navigation with Cmd/Ctrl+J (new chat), Cmd/Ctrl+K (search), T (tag)

## Tech Stack

- React 19 + TypeScript + Vite
- React Flow (@xyflow/react) - Infinite canvas
- Zustand - State management
- Dexie.js - IndexedDB wrapper
- shadcn/ui + Tailwind CSS - UI components
- @dnd-kit - Drag and drop

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/luansievers/threadflow.git
cd threadflow

# Install dependencies
npm install

# Start development server
npm run dev
```

### API Keys Configuration

ThreadFlow requires API keys to communicate with AI providers. Keys are stored locally in your browser.

1. Open the app and click the **Settings** icon (gear) in the sidebar
2. Enter your API keys:
   - **OpenAI**: Get your key at [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
   - **Anthropic**: Get your key at [console.anthropic.com](https://console.anthropic.com/)
3. Select your preferred default model

## Usage

1. **Start a conversation** - Type in the input at the bottom
2. **Branch from a response** - Click the "+" button on any AI message to explore a different direction
3. **Tag nodes** - Press `T` with a node selected to add a tag
4. **Navigate** - Use mouse/trackpad to pan and zoom the canvas
5. **Search** - Press `Cmd/Ctrl+K` to search across all conversations

## Scripts

```bash
npm run dev      # Start dev server
npm run build    # Production build
npm run lint     # Run ESLint
npm run preview  # Preview production build
```

## Screenshots

### Dark Mode
![Dark Mode](docs/images/dark-mode.png)

### Tags System
![Tags Demo](docs/images/tags-demo.png)

## License

This project is licensed under the GNU General Public License v3.0 - see the [LICENSE](LICENSE) file for details.
