import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Shield } from "lucide-react";
import { useLoginAdmin } from "@workspace/api-client-react";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export default function AdminLogin() {
  const [, setLocation] = useLocation();
  const { login } = useAdminAuth();
  const { toast } = useToast();
  const loginMutation = useLoginAdmin();

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (values: z.infer<typeof loginSchema>) => {
    loginMutation.mutate({ data: values }, {
      onSuccess: (res) => {
        login(res.token, res.user as any); // Type cast as Admin
        toast({ title: "Login successful", description: "Welcome back to FraudShield AI." });
        setLocation("/admin/dashboard");
      },
      onError: (err) => {
        toast({ title: "Login failed", description: err.data?.error || "Unknown error occurred", variant: "destructive" });
      }
    });
  };

  return (
    <div className="min-h-screen bg-[#102542] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#F36F21] rounded-full mix-blend-multiply filter blur-[100px] opacity-20"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600 rounded-full mix-blend-multiply filter blur-[100px] opacity-20"></div>
      </div>

      <Card className="w-full max-w-md shadow-2xl border-none z-10 bg-card/95 backdrop-blur-sm">
        <CardHeader className="space-y-3 pb-6 text-center">
          <div className="mx-auto bg-[#102542] w-16 h-16 rounded-xl flex items-center justify-center shadow-lg border border-[#F36F21]/20">
            <Shield className="w-8 h-8 text-[#F36F21]" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Bank of Baroda</p>
            <CardTitle className="text-2xl font-bold tracking-tight text-foreground">FraudShield AI</CardTitle>
          </div>
          <CardDescription>Enter your analyst credentials to access the command center</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <Label>Analyst Email</Label>
                    <FormControl>
                      <Input placeholder="analyst@bob.com" {...field} className="bg-background/50" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <Label>Password</Label>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} className="bg-background/50" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full bg-[#F36F21] hover:bg-[#F36F21]/90 text-white font-semibold h-11" disabled={loginMutation.isPending}>
                {loginMutation.isPending ? "Authenticating..." : "Access Command Center"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
