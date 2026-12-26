# ChangeLog

Client change requests with approval. Claude writes the draft through MCP, you
edit and publish it, your client approves or rejects each change.
The app calls no AI API.

## Run on your computer
Needs Node.js 20.11+ and MongoDB (local or Atlas).

    npm install
    cp .env.example .env      # then edit the values
    npm run build
    node --env-file=.env server/index.js

Open http://localhost:5000 and enter your ADMIN_KEY.

Make long random keys with:

    node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"

## Deploy (Render)
1. Push this folder to GitHub.
2. New Web Service. Build: `npm install && npm run build`. Start: `npm start`.
3. Add MONGO_URI (Atlas), ADMIN_KEY and MCP_KEY as environment variables.

## Connect Claude
After deploying, add a custom connector in Claude's connector settings with:

    https://YOUR-APP.onrender.com/mcp/YOUR_MCP_KEY

Claude on the web cannot reach localhost, so deploy first.
Keep that address private: anyone who has it can create and read requests.

## Demo (under 2 minutes)
1. Ask Claude: "Create a change request for my client Acme. They want to change the
   homepage banner, update the pricing section and add testimonials."
2. Open the review link, edit, Save, Publish.
3. Open the client link, approve one change, reject one with a comment.
4. Refresh the dashboard to see the decisions and history.
