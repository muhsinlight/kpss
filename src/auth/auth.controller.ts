import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserDto } from 'src/users/dto/user.dto';
import { ApiResponse } from 'src/common/responses/api-response';
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: UserDto) {
    const user = await this.authService.register(dto);
    const { password: _password, ...rest } = user as any;
    return new ApiResponse()
      .setData(rest)
      .success('Kayıt başarılı')
      .build();
  }

  @Post('login')
  async login(@Body() body: { username: string; password: string }) {
    const user = await this.authService.validateUser(body.username, body.password);
    if (!user) throw new UnauthorizedException('Kullanıcı adı veya parola hatalı');
    const token = await this.authService.login(user);
    return new ApiResponse()
      .setData(token)
      .success('Giriş başarılı')
      .build();
  }
}
