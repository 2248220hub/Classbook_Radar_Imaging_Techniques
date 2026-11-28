%% Lab 5 - First order statistical analysis (EX5 slides)
clear all; close all; clc
Pn = 1.5932e-13;                  % nominal noise power kT0BF [W]
N  = 1e5;
x  = sqrt(Pn)*randn(1,N);         % in-phase component, Gaussian N(0, Pn)
y  = sqrt(Pn)*randn(1,N);         % quadrature component

% mean and variance estimation
m = sum(x)/N;  v = sum(abs(x-m).^2)/N;
fprintf('mean %.3g, variance %.4g (nominal %.4g)\n', m, v, Pn)

% histogram -> pdf: divide by (number of samples * bin width)
n_intervalli = 100;
[h, centri] = hist(x, n_intervalli);
step = centri(2)-centri(1);  hh = h/(length(x)*step);
g = 1/sqrt(2*pi*Pn)*exp(-centri.^2/(2*Pn));
figure; plot(centri, hh, 'k+'); hold on; plot(centri, g); legend('simulated','theoretical'); title('Gaussian')

% envelope detector -> Rayleigh
r = sqrt(x.^2 + y.^2);
[h, centri] = hist(r, n_intervalli); step = centri(2)-centri(1); hh = h/(length(r)*step);
ray = centri/Pn.*exp(-centri.^2/(2*Pn));
figure; plot(centri, hh, 'k+'); hold on; plot(centri, ray); title('Rayleigh')
fprintf('E{r} = %.4g (theory sqrt(pi/2)*sigma = %.4g)\n', mean(r), sqrt(pi/2*Pn))

% square law detector -> exponential
z = x.^2 + y.^2;
fprintf('E{z} = %.4g (theory 2 sigma^2 = %.4g)\n', mean(z), 2*Pn)

% average of Nl intensities -> gamma
Nl = 4;  zz = mean(reshape(z(1:floor(N/Nl)*Nl), Nl, []), 1);
fprintf('gamma: E = %.4g, var = %.4g (theory 4 sigma^4/N = %.4g)\n', mean(zz), var(zz), 4*Pn^2/Nl)
