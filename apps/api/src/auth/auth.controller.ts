import { Body, Controller, Get, HttpCode, Inject, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import {
  loginInputSchema,
  registerInputSchema,
  resetRequestInputSchema,
  resetConfirmInputSchema,
  resetTokenInputSchema,
  accountNameInputSchema,
  type ResetRequestInput,
  type ResetConfirmInput,
  type AccountNameInput,
  type LoginInput,
  type RegisterInput,
} from '@agroconecta/contracts';
import { ContractValidationPipe } from '../contracts/contract-validation.pipe';
import { AuthService } from './auth.service';
import { AUTH_POLICY, AUTH_SETTINGS, type AuthSettings } from './auth.settings';
import {
  CsrfGuard,
  OriginGuard,
  PublicRateGuard,
  SessionGuard,
  sessionToken,
  type AuthRequest,
} from './auth.guards';
import { AuthError } from './auth.error';
import { PasswordResetService } from './password-reset.service';

@Controller('api/v1/auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly resets: PasswordResetService,
    @Inject(AUTH_SETTINGS) private readonly settings: AuthSettings,
  ) {}
  @Post('password-reset/request')
  @HttpCode(202)
  @UseGuards(OriginGuard, PublicRateGuard)
  resetRequest(
    @Body(new ContractValidationPipe(resetRequestInputSchema)) input: ResetRequestInput,
  ) {
    return this.resets.request(input.email);
  }
  @Post('password-reset/check')
  @HttpCode(200)
  @UseGuards(OriginGuard, PublicRateGuard)
  resetCheck(@Body(new ContractValidationPipe(resetTokenInputSchema)) input: { token: string }) {
    return this.resets.check(input.token);
  }
  @Post('password-reset/confirm')
  @HttpCode(200)
  @UseGuards(OriginGuard, PublicRateGuard)
  resetConfirm(
    @Body(new ContractValidationPipe(resetConfirmInputSchema)) input: ResetConfirmInput,
  ) {
    return this.resets.confirm(input);
  }
  @Post('register')
  @UseGuards(OriginGuard, PublicRateGuard)
  async register(@Body(new ContractValidationPipe(registerInputSchema)) input: RegisterInput) {
    return { data: await this.auth.register(input) };
  }
  @Post('login')
  @HttpCode(200)
  @UseGuards(OriginGuard, PublicRateGuard)
  async login(
    @Body(new ContractValidationPipe(loginInputSchema)) input: LoginInput,
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.login(input, sessionToken(request));
    response.cookie(AUTH_POLICY.cookieName, result.rawToken, {
      httpOnly: true,
      secure: this.settings.secureCookies,
      sameSite: 'lax',
      path: '/api/v1',
      expires: result.expiresAt,
      maxAge: AUTH_POLICY.absoluteMs,
    });
    return result.response;
  }
  @Get('me')
  @UseGuards(SessionGuard)
  me(@Req() request: AuthRequest) {
    const context = request.auth!;
    return this.auth.response(context.user, context.session);
  }
  @Get('session')
  async session(@Req() request: AuthRequest) {
    try {
      const { user, session } = await this.auth.authenticate(sessionToken(request));
      return { session: this.auth.response(user, session) };
    } catch (error) {
      if (!(error instanceof AuthError) || error.getStatus() !== 401) throw error;
      return { session: null };
    }
  }
  @Patch('account')
  @UseGuards(OriginGuard, SessionGuard, CsrfGuard)
  rename(
    @Req() request: AuthRequest,
    @Body(new ContractValidationPipe(accountNameInputSchema)) input: AccountNameInput,
  ) {
    return this.auth.rename(request.auth!, input.name);
  }
  @Post('session/activity')
  @HttpCode(204)
  @UseGuards(OriginGuard, SessionGuard, CsrfGuard)
  async activity(@Req() request: AuthRequest) {
    await this.auth.activity(request.auth!);
  }
  @Post('logout')
  @HttpCode(204)
  @UseGuards(OriginGuard)
  async logout(@Req() request: AuthRequest, @Res({ passthrough: true }) response: Response) {
    let context;
    try {
      context = await this.auth.authenticate(sessionToken(request));
    } catch (error) {
      if (!(error instanceof AuthError) || error.getStatus() !== 401) throw error;
    }
    if (context) {
      this.auth.assertCsrf(context, request.headers['x-csrf-token']);
      await this.auth.logout(context);
    }
    response.clearCookie(AUTH_POLICY.cookieName, {
      path: '/api/v1',
      sameSite: 'lax',
      httpOnly: true,
      secure: this.settings.secureCookies,
    });
  }
}
