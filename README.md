# SAU Portal

South Asian University club, event, budget and administration portal.

## Run Backend And Frontend Together

Open a terminal in this folder:

```powershell
cd sau-portal
npm start
```

Then open:

```text
http://localhost:3000
```

This is the recommended way because the backend serves the frontend and the API from the same port.

## If You Use VS Code Live Server

Start the backend first:

```powershell
cd sau-portal
npm start
```

Then open `frontend/index.html` with Live Server. The frontend will automatically call:

```text
http://localhost:3000/api
```

If your backend runs on another port, open the browser console and run:

```js
localStorage.setItem("sauApiBase", "http://localhost:YOUR_PORT");
location.reload();
```

To reset it:

```js
localStorage.removeItem("sauApiBase");
location.reload();
```
