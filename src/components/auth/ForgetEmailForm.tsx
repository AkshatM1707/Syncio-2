"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import React, { useState } from "react";
import { useAuth, useSignIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { RiLoader5Line } from "react-icons/ri";
import { toast } from "react-toastify";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const formSchema = z.object({
  email: z.string().email("This is not a valid email address"),
});

export default function ProfileForm({ onToggle }: { onToggle: () => void }) {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { isLoaded, signIn } = useSignIn();

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState("");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
    },
  });

  if (!isLoaded) {
    return null;
  }

  if (isSignedIn) {
    router.push("/");
    return null;
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      setIsLoading(true);
      const response = await signIn?.create({
        strategy: "reset_password_email_code",
        identifier: values.email,
      });
      if (response) {
        toast("Check your inbox or spam for the code");
        router.push("/reset-password");
        setError("");
        form.reset();
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
        toast("Error in sending code");
      } else {
        setError("An unknown error occurred");
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid w-full grow items-center px-4 sm:justify-center">
      <Card className="w-full sm:w-96 shadow-none border-none max-sm:p-0 max-sm:w-[90%]">
        <CardHeader>
          <CardTitle className="flex items-center justify-center text-nowrap max-sm:text-lg">
            Forgot Password{" "}
          </CardTitle>
          <CardDescription className="flex items-center justify-center text-nowrap max-sm:text-xs">
            Reset your password by entering your email below
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4 max-sm:space-y-2"
            >
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="max-sm:space-y-1">
                    <FormLabel className="text-sm">
                      Email for Password Retrieval
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter your email"
                        className="px-2 py-1"
                        autoFocus
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {error && <p className="text-red-500">{error}</p>}
              <Button
                type="submit"
                className="w-full max-sm:text-xs"
                disabled={isLoading}
              >
                {isLoading ? (
                  <RiLoader5Line className="size-4 animate-spin" />
                ) : (
                  "Send Code"
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="w-full flex items-center justify-center">
          <Button
            variant="link"
            size="sm"
            disabled={isLoading}
            onClick={() => {
              onToggle();
            }}
          >
            Back to Sign In?
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
