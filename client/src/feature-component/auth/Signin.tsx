import React, { useEffect, useState } from 'react'
import type { LoginPayload } from '@/types/user'
import type { RootState, AppDispatch } from '@/store/store'
import { useDispatch, useSelector } from 'react-redux'
import { loginUser } from './userSlice'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell'
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Eye, EyeOff, Loader2Icon } from "lucide-react";
import { MdOutlineEmail, MdOutlinePassword } from "react-icons/md";

const Signin: React.FC = () => {
    const [showPassword, setShowPassword] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [loginFailedMessage, setLoginFailedMessage] = useState("")

    const dispatch = useDispatch<AppDispatch>()
    const navigate = useNavigate()

    const formSchema = z.object({
        email: z
            .string()
            .trim()
            .min(1, { message: "Enter your email or username." }),
        password: z
            .string()
            .min(1, { message: "Enter your password." })
    })

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            email: "",
            password: ""
        },
    })

    const onSubmit = async (values: z.infer<typeof formSchema>) => {
        const payload: LoginPayload = {
            identifier: values.email,
            password: values.password,
        };
        setIsLoading(true)
        setLoginFailedMessage("")
        const result = await dispatch(loginUser(payload));
        if (loginUser.rejected.match(result)) {
            setLoginFailedMessage(typeof result.payload === "string" ? result.payload : "Couldn't sign you in. Try again")
        }
        setIsLoading(false)
    }

    const token = useSelector((state: RootState) => state.user.token)
    useEffect(() => {
        if (token) {
            navigate('/dashboard')
        }
    }, [token, navigate])

    return (
        <AuthShell
            headline="Welcome back."
            sub="Sign in and pick up where you left off."
        >
                <Card className="w-full max-w-[440px] border-0 shadow-none xl:shadow-xl xl:border xl:border-border">
                    <CardHeader className="text-center xl:text-left space-y-2 pb-6">
                        <CardTitle className="text-2xl xl:text-3xl font-bold text-foreground">
                            Sign in to your account
                        </CardTitle>
                        <CardDescription className='text-muted-foreground'>
                            Use your email or username
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        <Form {...form}>
                            <form id="signin-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                                {/* Email */}
                                <FormField
                                    control={form.control}
                                    name="email"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-foreground font-medium flex items-center gap-2">
                                                <MdOutlineEmail className="text-muted-foreground" />
                                                Email or username
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="text"
                                                    autoComplete="username"
                                                    autoCapitalize="none"
                                                    placeholder="your@email.com"
                                                    className='h-12 bg-muted border-border focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg'
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage className='text-error text-sm' />
                                        </FormItem>
                                    )}
                                />

                                {/* Password */}
                                <FormField
                                    control={form.control}
                                    name="password"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-foreground font-medium flex items-center gap-2">
                                                <MdOutlinePassword className="text-muted-foreground" />
                                                Password
                                            </FormLabel>
                                            <FormControl>
                                                <div className="relative">
                                                    <Input
                                                        type={showPassword ? "text" : "password"}
                                                        autoComplete="current-password"
                                                        placeholder="Enter your password"
                                                        className='h-12 bg-muted border-border focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg pr-12'
                                                        {...field}
                                                    />
                                                    <button
                                                        type="button"
                                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                                        onClick={() => setShowPassword(!showPassword)}
                                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                                    >
                                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                                    </button>
                                                </div>
                                            </FormControl>
                                            <FormMessage className='text-error text-sm' />
                                        </FormItem>
                                    )}
                                />

                                <div className="flex justify-end">
                                    <Link
                                        to="/reset-password"
                                        className='text-sm text-primary hover:text-accent font-medium transition-colors'
                                    >
                                        Forgot password?
                                    </Link>
                                </div>
                            </form>
                        </Form>
                    </CardContent>

                    <CardFooter className="flex-col gap-4 pt-2">
                        {loginFailedMessage && (
                            <div role="alert" className='w-full p-3 rounded-lg bg-error/10 border border-error/20 text-error text-sm font-medium text-center'>
                                {loginFailedMessage}
                            </div>
                        )}

                        <Button
                            type="submit"
                            className="w-full h-12 text-base font-semibold bg-primary hover:bg-accent rounded-lg shadow-md transition-all duration-200"
                            form="signin-form"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <Loader2Icon className="animate-spin mr-2" size={18} />
                                    Signing in...
                                </>
                            ) : (
                                "Sign in"
                            )}
                        </Button>


                        <p className='mt-4 text-sm text-muted-foreground'>
                            Don't have an account?{' '}
                            <Link to="/auth?mode=signup" className='text-primary hover:text-accent font-semibold transition-colors'>
                                Sign up
                            </Link>
                        </p>
                    </CardFooter>
                </Card>
        </AuthShell>
    )
}

export default Signin
