%% Lab 4 - Sidelobe level control with weight windows (EX4 slides)
clear all; close all; clc
tau = 1e-6; N = 100; Tc = tau/N; Fc = 1/Tc;
t = (0:N-1)*Tc;
c = ones(1,N);                                % rectangular pulse
n = 0:N-1;
peso = 0.54 - 0.46*cos(2*pi*n/(N-1));         % Hamming weights (same as hamming(N)')
c_pesato = c.*peso;

N1 = 1000;                                    % zero padding to see the spectrum shape
C1 = fftshift(fft([c zeros(1,N1-N)]));
C2 = fftshift(fft([c_pesato zeros(1,N1-N)]));
f  = (-N1/2:N1/2-1)*Fc/N1;

figure
plot(f*1e-6, 20*log10(abs(C1)/max(abs(C1))), 'b'); hold on
plot(f*1e-6, 20*log10(abs(C2)/max(abs(C2))), 'k')
legend('rectangular','Hamming'); xlabel('frequency (MHz)'); ylabel('dB'); axis([-6 6 -60 0]); grid on

% peak sidelobe level: highest local maximum outside the main lobe
for q = 1:2
  if q == 1, s = abs(C1)/max(abs(C1)); else, s = abs(C2)/max(abs(C2)); end
  k0 = N1/2+1;  k = k0;  while s(k+1) < s(k), k = k+1; end   % first null
  fprintf('SLL = %.2f dB\n', 20*log10(max(s(k:end))))
end
eta = sum(peso)^2/(N*sum(peso.^2));
fprintf('Hamming efficiency (SNR loss) eta = %.3f\n', eta)
