<?php

use App\Http\Middleware\EnsureEmailVerified;
use App\Http\Middleware\EnsureRole;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

$app = Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Every guarded route in this application is an API route, and there is
        // no `login` route here: the SPA owns that screen. Left at its default,
        // the framework redirects guests to `route('login')`, which throws
        // RouteNotFoundException — so a request with no token answered 500
        // instead of the 401 the frontend relies on to send the user back to
        // the login form. Returning null keeps the authentication exception
        // intact, and it renders as JSON because every path is under api/*.
        $middleware->redirectGuestsTo(fn (Request $request) => null);

        $middleware->alias([
            'role' => EnsureRole::class,
            'verified' => EnsureEmailVerified::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();

return $app;