using System;
using System.IO;
using System.Net;
using System.Text;
using System.Diagnostics;
using System.Threading;
using System.Windows.Forms;

namespace CafeControl
{
    class Program
    {
        private static HttpListener listener;
        private static string appDir;
        private static int port = 8085;

        [STAThread]
        static void Main(string[] args)
        {
            appDir = AppDomain.CurrentDomain.BaseDirectory;

            // Find an open port
            try
            {
                listener = new HttpListener();
                listener.Prefixes.Add("http://127.0.0.1:" + port + "/");
                listener.Start();
            }
            catch
            {
                port = 8089;
                listener = new HttpListener();
                listener.Prefixes.Add("http://127.0.0.1:" + port + "/");
                listener.Start();
            }

            // Start HTTP Server in background thread
            Thread serverThread = new Thread(ListenRequests);
            serverThread.IsBackground = true;
            serverThread.Start();

            // Launch Edge in Standalone App Window Mode
            string url = "http://127.0.0.1:" + port + "/";
            string edgePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe";
            if (!File.Exists(edgePath))
            {
                edgePath = @"C:\Program Files\Microsoft\Edge\Application\msedge.exe";
            }

            Process edgeProcess = null;

            if (File.Exists(edgePath))
            {
                string dataDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "CafeControlData");
                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = edgePath,
                    Arguments = "--app=" + url + " --user-data-dir=\"" + dataDir + "\" --window-size=1280,800",
                    UseShellExecute = false
                };
                edgeProcess = Process.Start(psi);
            }
            else
            {
                // Fallback to default browser
                Process.Start(url);
            }

            if (edgeProcess != null)
            {
                edgeProcess.WaitForExit();
            }
            else
            {
                // Keep server alive if opened in external browser until console close
                MessageBox.Show("Café Control está ejecutándose en: " + url + "\nPresione OK para cerrar.", "Café Control", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }

            try { listener.Stop(); } catch { }
        }

        private static void ListenRequests()
        {
            while (listener.IsListening)
            {
                try
                {
                    HttpListenerContext context = listener.GetContext();
                    ThreadPool.QueueUserWorkItem((o) => ProcessRequest(context));
                }
                catch { break; }
            }
        }

        private static void ProcessRequest(HttpListenerContext context)
        {
            string reqPath = context.Request.Url.AbsolutePath;
            if (reqPath == "/") reqPath = "/index.html";

            string filePath = Path.Combine(appDir, reqPath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));

            if (File.Exists(filePath))
            {
                try
                {
                    byte[] bytes = File.ReadAllBytes(filePath);
                    context.Response.ContentType = GetMimeType(filePath);
                    context.Response.ContentLength64 = bytes.Length;
                    context.Response.OutputStream.Write(bytes, 0, bytes.Length);
                }
                catch
                {
                    context.Response.StatusCode = 500;
                }
            }
            else
            {
                context.Response.StatusCode = 404;
                byte[] notFound = Encoding.UTF8.GetBytes("404 - Archivo no encontrado");
                context.Response.OutputStream.Write(notFound, 0, notFound.Length);
            }
            context.Response.OutputStream.Close();
        }

        private static string GetMimeType(string path)
        {
            string ext = Path.GetExtension(path).ToLower();
            switch (ext)
            {
                case ".html": return "text/html; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".js": return "application/javascript; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".png": return "image/png";
                case ".jpg": case ".jpeg": return "image/jpeg";
                case ".svg": return "image/svg+xml";
                case ".ico": return "image/x-icon";
                case ".woff2": return "font/woff2";
                default: return "application/octet-stream";
            }
        }
    }
}
