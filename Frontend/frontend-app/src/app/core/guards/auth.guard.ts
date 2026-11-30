import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = route => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (!auth.isAuthenticated()) return router.parseUrl('/auth/login');

    const expectedRoles = route.data['roles'] as string[] | undefined;
    const role = auth.getUserRole();
    return !expectedRoles?.length || (role !== null && expectedRoles.includes(role))
        ? true
        : router.parseUrl(auth.getDashboardPath() ?? '/');
};
