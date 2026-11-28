%% Lab 2 - Chirp compression: matched filter and dechirping (EX2 slides)
clear all; close all; clc
B = 133.5; tau = 1; mi = B/tau;       % MHz and microseconds -> mi in MHz/us
N = 8192; T_c = tau/N;
t  = ((1:N)-1)*T_c - tau/2;
t1 = ((1:2*N-1)-1)*T_c - tau;         % axis of the full convolution

c = exp(1j*pi*mi*t.^2);               % chirp
h = sqrt(mi)*exp(-1j*pi*mi*(-t).^2);  % matched filter h(t) = k c*(-t), H(0) = 1
w = conv(c, h);                       % simulated compression
u  = mi.*t1.*(tau-abs(t1));                      % argument of the sinc
w1 = sqrt(B*tau).*(1-abs(t1)/tau).*sin(pi*u)./(pi*u);   % theory
w1(u==0) = sqrt(B*tau);

figure
plot(t1, T_c*abs(w), 'g', 'LineWidth', 2.5); hold on; plot(t1, abs(w1), 'k')
legend('simulated','theory'); xlabel('time (\mus)'); axis([-0.05 0.05 0 12])
a  = T_c*abs(w)/max(T_c*abs(w));
k4 = find(a >= 10^(-4/20));
fprintf('-4 dB width = %.4f us  (1/B = %.4f us)\n', (k4(end)-k4(1))*T_c, 1/B)
fprintf('compression gain B*tau = %.1f\n', B*tau)

%% dechirping
D = 10e3; S = 200; c0 = 3e8;                % scene distance and extent [m]
Bh = 133.5e6; tauh = 1e-6; mih = Bh/tauh;
t_0 = 2*D/c0;  T1 = 2*S/c0 + tauh;          % reference centre and duration
Nd = 2048; Tcd = tauh/Nd;
tn = t_0 - T1/2 + (0:round(T1/Tcd)-1)*Tcd;  % time axis of the reference window
Deltat = 2*S/5/c0;  rit = t_0 + Deltat;     % target 40 m (= S/5) beyond the scene centre
c_r = exp(1j*pi*mih*(tn-rit).^2).*(abs(tn-rit) < tauh/2);
rif = exp(-1j*pi*mih*(tn-t_0).^2);
b   = c_r .* rif;                           % beat signal: tone at mu*Deltat
Nf  = 2^16; Bf = fftshift(fft(b, Nf)); f = (-Nf/2:Nf/2-1)/(Nf*Tcd);
[~, kp] = max(abs(Bf));
fprintf('beat frequency %.3f MHz (theory mu*Deltat = %.3f MHz) -> range %.1f m\n', ...
        abs(f(kp))/1e6, mih*Deltat/1e6, abs(f(kp))*c0/(2*mih))
figure; plot(f/1e6, abs(Bf)/max(abs(Bf))); xlim([-60 60]); xlabel('MHz'); title('dechirped spectrum')
