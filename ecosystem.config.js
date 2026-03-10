module.exports = {
    apps: [
        {
            name: "arclight-backend",
            script: "manage.py",
            interpreter: "d:/haissa/ArcLight/backend/.venv/Scripts/python.exe",
            args: "runserver 0.0.0.0:8000",
            cwd: "d:/haissa/ArcLight/backend",
            watch: false,
            env: {
                PYTHONUNBUFFERED: "1",
            },
        },
        {
            name: "arclight-frontend",
            script: "node_modules/vite/bin/vite.js",
            args: "--host 0.0.0.0 --port 8080",
            cwd: "d:/haissa/ArcLight/frontend",
            watch: false,
        },
    ],
};

// Access URLs:
// Frontend: http://localhost:8080
// Backend API: http://localhost:8000
// Backend Admin: http://localhost:8000/admin
