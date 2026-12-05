"use client";

import { z } from "zod";
import Link from "next/link";
import { toast } from "sonner";
import { auth } from "@/firebase/client";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from "firebase/auth";

import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

import { signIn, signUp } from "@/lib/actions/auth.action";
import FormField from "./FormField";

const authFormSchema = (type: FormType) => {
  return z.object({
    name: type === "sign-up" ? z.string().min(3) : z.string().optional(),
    email: z.string().email(),
    // Only new passwords get the length rule; existing accounts may have shorter ones.
    password:
      type === "sign-up"
        ? z.string().min(8, "Password must be at least 8 characters")
        : z.string().min(1, "Password is required"),
  });
};

// Map Firebase client errors to plain messages instead of dumping the raw error.
const authErrorMessage = (error: unknown) => {
  const code = (error as { code?: string })?.code ?? "";
  if (code === "auth/email-already-in-use") return "This email is already in use.";
  if (
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found"
  )
    return "Incorrect email or password.";
  if (code === "auth/too-many-requests")
    return "Too many attempts. Please try again later.";
  if (code === "auth/weak-password") return "Please choose a stronger password.";
  return "Something went wrong. Please try again.";
};

const AuthForm = ({ type }: { type: FormType }) => {
  const router = useRouter();

  const formSchema = authFormSchema(type);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    try {
      if (type === "sign-up") {
        const { name, email, password } = data;

        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

        const result = await signUp({
          name: name!,
          idToken: await userCredential.user.getIdToken(),
        });

        if (!result.success) {
          // Don't leave an auth account behind with no profile.
          await userCredential.user.delete().catch(() => {});
          toast.error(result.message);
          return;
        }

        // Client-side auth state isn't needed; the session cookie is created on sign-in.
        await firebaseSignOut(auth);

        toast.success("Account created successfully. Please sign in.");
        router.push("/sign-in");
      } else {
        const { email, password } = data;

        const userCredential = await signInWithEmailAndPassword(
          auth,
          email,
          password
        );

        const idToken = await userCredential.user.getIdToken();
        if (!idToken) {
          toast.error("Sign in Failed. Please try again.");
          return;
        }

        const result = await signIn({ idToken });
        if (!result.success) {
          toast.error(result.message);
          return;
        }

        toast.success(result.message);
        router.push("/");
      }
    } catch (error) {
      console.error(error);
      toast.error(authErrorMessage(error));
    }
  };

  const isSignIn = type === "sign-in";

  return (
    <div className="w-full max-w-[440px] rounded-3xl bg-hero-2 px-8 py-10 sm:px-10">
      <h1 className="font-display text-4xl font-light leading-none">
        {isSignIn ? "Sign in to Candor" : "Create your Candor account"}
      </h1>
      <p className="mt-3 text-sm text-on-hero-2">
        {isSignIn
          ? "Pick up where you left off."
          : "Three free interviews every month."}
      </p>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 w-full space-y-5">
          {!isSignIn && (
            <FormField
              control={form.control}
              name="name"
              label="Name"
              placeholder="Your name"
              type="text"
            />
          )}

          <FormField
            control={form.control}
            name="email"
            label="Email"
            placeholder="you@example.com"
            type="email"
          />

          <FormField
            control={form.control}
            name="password"
            label="Password"
            placeholder="Enter your password"
            type="password"
          />

          <Button
            type="submit"
            disabled={form.formState.isSubmitting}
            className="h-11 w-full cursor-pointer rounded-[14px] bg-accent text-[15px] font-semibold text-ink hover:bg-accent/85"
          >
            {isSignIn ? "Sign in" : "Create account"}
          </Button>
        </form>
      </Form>

      <p className="mt-6 text-sm text-on-hero-2">
        {isSignIn ? "No account yet?" : "Have an account already?"}
        <Link
          href={isSignIn ? "/sign-up" : "/sign-in"}
          className="ml-1 font-semibold text-accent"
        >
          {isSignIn ? "Sign up" : "Sign in"}
        </Link>
      </p>
    </div>
  );
};

export default AuthForm;
