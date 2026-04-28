import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { BookOpen, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const loginMutation = trpc.localAuth.login.useMutation({
    onSuccess: (data) => {
      localStorage.setItem("local_auth_token", data.token);
      toast.success("Login successful");
      window.location.href = "/";
    },
    onError: (err) => {
      setError(err.message);
      toast.error(err.message);
    },
  });

  const registerMutation = trpc.localAuth.register.useMutation({
    onSuccess: (data) => {
      localStorage.setItem("local_auth_token", data.token);
      toast.success("Account created successfully");
      window.location.href = "/";
    },
    onError: (err) => {
      setError(err.message);
      toast.error(err.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (isLogin) {
      loginMutation.mutate({ email, password });
    } else {
      registerMutation.mutate({ name, email, password, role });
    }
  };

  const isLoading = loginMutation.isPending || registerMutation.isPending;

  const demoCredentials = [
    { email: "student@library.edu", password: "password123", role: "Student" },
    { email: "teacher@library.edu", password: "password123", role: "Teacher" },
    { email: "staff@library.edu", password: "password123", role: "Staff" },
    { email: "admin@library.edu", password: "password123", role: "Admin" },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-0 bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="hidden lg:flex bg-zinc-900 flex-col justify-between p-10 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-10 left-10 w-32 h-32 border border-white/30 rounded-lg" />
            <div className="absolute top-20 right-16 w-20 h-20 border border-white/20 rounded-lg" />
            <div className="absolute bottom-32 left-20 w-40 h-24 border border-white/20 rounded-lg" />
            <div className="absolute bottom-16 right-10 w-28 h-28 border border-white/30 rounded-lg" />
            <div className="absolute top-1/2 left-1/3 w-16 h-16 bg-white/10 rounded-lg" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-zinc-900" />
              </div>
              <div>
                <h2 className="text-white font-bold text-lg tracking-tight">Central Library</h2>
                <p className="text-zinc-400 text-[10px] uppercase tracking-widest font-medium">Management System</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 space-y-6">
            <h3 className="text-white text-3xl font-bold leading-tight">
              Smart library
              <br />
              management
            </h3>
            <p className="text-zinc-400 text-sm leading-relaxed max-w-xs">
              Streamline your library operations with our comprehensive system.
              Manage books, track borrows, handle fines, and generate reports.
            </p>
          </div>

          <div className="relative z-10 mt-auto pt-10">
            <p className="text-zinc-500 text-xs mb-3">Demo accounts available:</p>
            <div className="grid grid-cols-2 gap-2">
              {demoCredentials.map((cred) => (
                <button
                  key={cred.email}
                  onClick={() => {
                    setEmail(cred.email);
                    setPassword(cred.password);
                    setIsLogin(true);
                  }}
                  className="text-left px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors group"
                >
                  <p className="text-white text-xs font-medium">{cred.role}</p>
                  <p className="text-zinc-500 text-[10px] group-hover:text-zinc-400">{cred.email}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-8 lg:p-10 flex flex-col justify-center">
          <div className="max-w-sm mx-auto w-full">
            <div className="mb-8">
              <h2 className="text-xl font-bold text-zinc-900 mb-1">{isLogin ? "Welcome back" : "Create account"}</h2>
              <p className="text-sm text-zinc-500">
                {isLogin ? "Sign in to access your library account" : "Register for a new library account"}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-600">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Full Name</label>
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-lg text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all" placeholder="Enter your name" />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-lg text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all" placeholder="Enter your email" />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Password</label>
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-lg text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all pr-10" placeholder="Enter your password" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {!isLogin && (
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Role</label>
                  <select value={role} onChange={(e) => setRole(e.target.value as "student" | "teacher")} className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-lg text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all">
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                  </select>
                </div>
              )}

              <button type="submit" disabled={isLoading} className="w-full px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                {isLoading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-zinc-500">
              {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
              <button onClick={() => { setIsLogin(!isLogin); setError(""); }} className="font-medium text-zinc-900 hover:underline">
                {isLogin ? "Sign up" : "Sign in"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
