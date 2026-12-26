import type { ErrorComponentProps } from "@tanstack/react-router";
export function AppErrorComponent({reset}:ErrorComponentProps){
 return <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center" role="alert">
 <h1 className="font-display text-3xl">The store couldn’t load</h1>
 <p>Please check your connection and try again.</p>
 <button type="button" className="btn btn-gold" onClick={()=>{reset();window.location.reload();}}>Try again</button>
 <a href="/" className="btn btn-outline">Back to store</a></main>;
}
