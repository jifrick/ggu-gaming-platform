# Global Gaming University (GGU)

A modern gaming skills platform built with HTML, CSS, JavaScript, and Supabase.

## Features

- 🎮 **Skill Tests** - Interactive gaming knowledge tests with certificates
- 👥 **Clan System** - Create and manage gaming clans
- 🏆 **Leaderboard** - Competitive ranking system
- 📜 **Certificates** - Earn certificates for passing tests (70%+)
- 👤 **User Profiles** - Personalized dashboards with stats tracking
- 🔐 **Authentication** - Secure login with email verification
- 🆔 **Unique GGU IDs** - Auto-generated player IDs

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Supabase (PostgreSQL, Authentication, Real-time)
- **Hosting**: Static hosting compatible (Vercel, Netlify, etc.)

## Setup

1. Clone the repository
2. Set up Supabase project and run SQL migrations:
   - `ggu_id_setup.sql`
   - `clan_setup.sql`
   - `username_change_restriction.sql`
3. Update Supabase credentials in `script.js`
4. Serve locally: `npx serve`

## Database Schema

- `user_profiles` - User data with GGU IDs
- `clans` - Gaming clan information
- `clan_members` - Clan membership tracking

## License

MIT License

## Author

Global Gaming University Team
