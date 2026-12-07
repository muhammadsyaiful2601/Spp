<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        if (app()->environment('testing')) {
            $this->seedTestAccounts();

            return;
        }

        if (User::query()->exists()) {
            $this->command?->warn('Tabel users sudah berisi akun; seeder tidak mengubah akun yang ada.');

            return;
        }

        if ($this->command === null || ! function_exists('stream_isatty') || ! stream_isatty(STDIN)) {
            throw new RuntimeException('Seeder akun awal membutuhkan terminal interaktif untuk memasukkan kredensial.');
        }

        $this->command->info('Membuat tepat dua akun awal. Password dimasukkan tersembunyi dan minimal 12 karakter.');
        $pimpinan = $this->promptAccount('Pimpinan', 'pimpinan', 'noviefendi');
        $bendahara = $this->promptAccount(
            'Bendahara',
            'admin',
            'bendahara',
            [$pimpinan['username']],
            [$pimpinan['email']],
            true,
        );

        DB::transaction(function () use ($pimpinan, $bendahara): void {
            $this->createAccount($pimpinan);
            $this->createAccount($bendahara);
        });

        $this->command->info('Akun pimpinan dan bendahara berhasil dibuat. Verifikasi email diperlukan saat login pertama.');
    }

    private function promptAccount(
        string $label,
        string $role,
        string $defaultUsername,
        array $reservedUsernames = [],
        array $reservedEmails = [],
        bool $askUsername = false,
    ): array {
        $this->command->line('');
        $this->command->line("Akun {$label}");

        $name = $this->askRequired(
            "Nama {$label}",
            $label === 'Pimpinan' ? 'Pimpinan Sekolah' : 'Bendahara Sekolah',
        );
        $username = $askUsername
            ? $this->askUsername($defaultUsername, $reservedUsernames)
            : $this->availableUsername($defaultUsername);
        $email = $this->askEmail($reservedEmails);
        $password = $this->askPassword($label);

        return compact('name', 'username', 'email', 'password', 'role');
    }

    private function askRequired(string $question, ?string $default = null): string
    {
        do {
            $answer = trim((string) $this->command->ask($question, $default));
            if ($answer !== '') {
                return $answer;
            }
            $this->command->error('Nilai ini wajib diisi.');
        } while (true);
    }

    private function askUsername(string $default, array $reserved): string
    {
        do {
            $username = $this->askRequired('Username bendahara', $default);
            if (! preg_match('/^[A-Za-z0-9_-]{3,100}$/', $username)) {
                $this->command->error('Username harus 3-100 karakter: huruf, angka, garis bawah, atau tanda hubung.');

                continue;
            }
            if (in_array($username, $reserved, true) || User::query()->where('username', $username)->exists()) {
                $this->command->error('Username sudah dipakai.');

                continue;
            }

            return $username;
        } while (true);
    }

    private function availableUsername(string $username): string
    {
        if (User::query()->where('username', $username)->exists()) {
            throw new RuntimeException("Username pimpinan '{$username}' sudah dipakai.");
        }

        return $username;
    }

    private function askEmail(array $reserved): string
    {
        do {
            $email = $this->askRequired('Email aktif untuk verifikasi akun');
            if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $this->command->error('Format email tidak valid.');

                continue;
            }
            if (in_array(strtolower($email), array_map('strtolower', $reserved), true)
                || User::query()->where('email', $email)->exists()) {
                $this->command->error('Email sudah dipakai.');

                continue;
            }

            return $email;
        } while (true);
    }

    private function askPassword(string $label): string
    {
        do {
            $password = (string) $this->command->secret("Password {$label} (minimal 12 karakter)");
            if (strlen($password) < 12) {
                $this->command->error('Password harus minimal 12 karakter.');

                continue;
            }

            $confirmation = (string) $this->command->secret('Ulangi password');
            if (! hash_equals($password, $confirmation)) {
                $this->command->error('Password tidak sama.');

                continue;
            }

            return $password;
        } while (true);
    }

    private function createAccount(array $account): void
    {
        $user = new User;
        $user->forceFill([
            'name' => $account['name'],
            'username' => $account['username'],
            'email' => $account['email'],
            'password' => $account['password'],
            'role' => $account['role'],
            'is_active' => true,
            'email_verified_at' => null,
        ])->save();
    }

    private function seedTestAccounts(): void
    {
        $this->seedTestUser('admin', 'Admin Keuangan', 'admin@example.test', 'admin', true);
        $this->seedTestUser('pimpinan', 'Pimpinan Sekolah', 'pimpinan@example.test', 'pimpinan', true);
        $this->seedTestUser('bendahara-seed-1', 'Bendahara Satu', 'bendahara-seed-1@example.test', 'admin', false);
        $this->seedTestUser('bendahara-seed-2', 'Bendahara Dua', 'bendahara-seed-2@example.test', 'admin', false);
        $this->seedTestUser('bendahara-seed-3', 'Bendahara Tiga', 'bendahara-seed-3@example.test', 'admin', false);
    }

    private function seedTestUser(string $username, string $name, string $email, string $role, bool $isActive): void
    {
        $user = User::updateOrCreate(
            ['username' => $username],
            ['name' => $name, 'email' => $email, 'password' => Hash::make('password')],
        );

        $user->forceFill([
            'role' => $role,
            'is_active' => $isActive,
            'email_verified_at' => null,
            'email_verification_token' => null,
            'email_verification_sent_at' => null,
        ])->save();
    }
}
