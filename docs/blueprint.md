# **App Name**: ZapFlow CRM

## Core Features:

- Login Interface: A basic login screen (email/password) for aesthetic purposes, styled in dark mode.
- Dashboard KPIs: Display key performance indicators (KPIs) such as new conversations, active conversations, pending replies, and average first contact time, with options to view data for today, the last 7 days, and the last 30 days.
- Inbox Message Center: A three-column layout for managing WhatsApp messages, including filters, a conversation list with SLA badges, and a conversation window with a message composer and lead information.
- Leads Table: A table view of leads with filtering and search capabilities, displaying key information such as name, phone, last contact, stage, owner, origin (UTM), and tags, with simulated mass actions.
- Pipeline Kanban: A Kanban board to visualize the sales pipeline stages (New, Qualifying, Negotiation, Won, Lost) with drag-and-drop functionality to move leads between stages.
- Reporting Dashboards: Display KPIs and generate graphs using Recharts, with mock data to visualize metrics like conversion per stage, messages by channel, and average time to first contact.
- Configuration Forms: Static forms for managing users, message templates, tags, stages, and integrations (Meta, WhatsApp, Stape) to simulate configuration options.

## Style Guidelines:

- Background color: Dark charcoal (#0B0B0F) to maintain the dark mode aesthetic.
- Primary color: Vibrant green (#00FF88) for a striking, energetic accent.
- Accent color: A slightly desaturated teal (#00D172) to complement the primary green, while providing contrast.
- Body and headline font: 'Inter' (sans-serif) for a modern and readable UI. Note: currently only Google Fonts are supported.
- Use 'lucide-react' icons throughout the application, ensuring consistency and clarity.
- Implement a responsive layout that adapts to different screen sizes, focusing on a desktop-first approach with collapsible columns for tablet and mobile devices.
- Subtle transitions and animations (e.g., for toasts and drawer openings) to enhance the user experience.