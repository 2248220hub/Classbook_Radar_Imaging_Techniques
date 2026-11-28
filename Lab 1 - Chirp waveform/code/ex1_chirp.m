%% Lab 1 - Chirp waveform (EX1 slides)
clear all; close all; clc
B   = 100e6;            % bandwidth [Hz]
tau = 1e-6;             % duration [s]
mi  = B/tau;            % chirp rate [Hz/s]
N   = 128;              % samples (power of 2), Fc = N/tau = 128 MHz > B
T_c = tau/N;  f_c = 1/T_c;
t   = ((1:N)-1)*T_c - tau/2;          % time axis  -tau/2 <= t < tau/2

c = exp(1j*pi*mi*t.^2);               % simulated chirp (baseband)
Modulo_c = ones(1,N);                 % theoretical amplitude
Fase_c   = pi*mi*t.^2;                % theoretical phase

figure
plot(t*1e6, abs(c), '.'); hold on; plot(t*1e6, Modulo_c, 'r')
axis([-tau*1e6/2 tau*1e6/2 0 2]); legend('simulated','theory'); xlabel('time (\mus)'); title('amplitude')

Fase_cu = unwrap(angle(c));           % unwrap: angle() is in [-pi, pi]
D_F = Fase_c(N/2) - Fase_cu(N/2);     % align the constant 2k*pi
figure
plot(t*1e6, Fase_cu + D_F, '.'); hold on; plot(t*1e6, Fase_c, 'r')
legend('simulated','theory'); xlabel('time (\mus)'); title('phase [rad]')

f_ist = diff(Fase_cu)/(2*pi*T_c);     % instantaneous frequency
figure
plot(t(1:end-1)*1e6, f_ist/1e6, '.'); hold on; plot(t*1e6, mi*t/1e6, 'r')
xlabel('time (\mus)'); ylabel('MHz'); title('instantaneous frequency = \mu t')

% spectrum: DFT samples at f_k = (k-1)/(N T_c), zero padding to see the shape
N1 = 8*N;
C  = fftshift(fft(c, N1));
f  = (-N1/2:N1/2-1)*f_c/N1;
figure
plot(f/1e6, abs(C)*T_c/sqrt(1/mi), 'b'); hold on
plot([-B/2 -B/2 B/2 B/2]/1e6, [0 1 1 0], 'r--')
xlabel('frequency (MHz)'); ylabel('|C(f)| \cdot \surd\mu'); title('spectrum: almost rect_B(f), Fresnel ripples')
fprintf('time-bandwidth product B*tau = %g\n', B*tau)
